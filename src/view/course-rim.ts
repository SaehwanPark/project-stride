import { exposedRim } from './exposed-rim';
import type { RaceMetric } from '@sim/course-scale';
import type { Deck } from '@sim/junctions';
import type { SurfaceType } from '@shared/index';

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}
interface Line {
  readonly a: Point;
  readonly b: Point;
  readonly surface: SurfaceType;
  readonly length: number;
}
interface Shoulder extends Point {
  readonly material: SurfaceType;
  readonly length: number;
  readonly tx: number;
  readonly tz: number;
}

// A step has two rim points at the same plan coordinates and different
// levels. Keep the edge orientation consistent, with the road on the right.
const outlines = (decks: readonly Deck[], metric: RaceMetric) => {
  const clip = metric.kind === 'metre' ? exposedRim(decks) : undefined;
  const lines: Line[] = [];
  for (const { branch, seamSide, surface, vertices: v } of decks) {
    // Each row is the two endpoints of a single cross-section.
    const point = (i: number): Point => ({ x: v[i]!, y: v[i + 1]!, z: v[i + 2]! });
    for (const side of [1, -1]) {
      if (seamSide === side) continue;
      for (let k = 6; k < v.length; k += 6) {
        const a = point(side === 1 ? k - 3 : k);
        const b = point(side === 1 ? k + 3 : k - 6);
        for (const [from, to] of clip ? clip(a, b, branch) : [[a, b] as const]) {
          const length = Math.hypot(to.x - from.x, to.z - from.z);
          if (length > 0.00001) lines.push({ a: from, b: to, surface, length });
        }
      }
    }
  }
  return lines;
};
const chain = (list: Line[], closed: boolean) => {
  const points: Shoulder[] = list.map(({ a, b, surface, length }, i) => {
    const prev = list[i - 1] ?? (closed ? list.at(-1) : undefined);
    return {
      ...a,
      y: prev ? (a.y + prev.b.y) / 2 : a.y,
      material: surface,
      length,
      tx: (b.x - a.x) / length,
      tz: (b.z - a.z) / length,
    };
  });
  // An open custom route must never grow a rail back across the course.
  const end = list.at(-1),
    last = points.at(-1);
  if (!closed && last && end) points.push({ ...last, ...end.b, length: 0 });
  return points;
};
export const contours = (decks: readonly Deck[], metric: RaceMetric) => {
  // A steering split can be a fraction of a millimetre off the adjacent
  // strip in plan. Join their ends, keeping the authored corners intact.
  const units = metric.kind === 'metre' ? 100 : 10000;
  const key = (p: Point) => Math.round(p.x * units) + ':' + Math.round(p.z * units);
  const lines = outlines(decks, metric).filter(
    (line) => metric.kind !== 'metre' || key(line.a) !== key(line.b),
  );
  const byStart = new Map<string, Line[]>();
  const ends = new Set<string>();
  for (const edge of lines) {
    const id = key(edge.a);
    const list = byStart.get(id);
    if (list) list.push(edge);
    else byStart.set(id, [edge]);
    ends.add(key(edge.b));
  }
  const result: Shoulder[][] = [];
  const used = new Set<Line>();
  const follow = (first: Line) => {
    if (used.has(first)) return;
    let e: Line | undefined = first;
    const loop: Line[] = [];
    while (e && !used.has(e)) {
      loop.push(e);
      used.add(e);
      const { b }: Line = e;
      e = byStart
        .get(key(b))
        ?.find((q) => Math.abs(q.a.y - b.y) < 0.5 && (!used.has(q) || q === first));
    }
    result.push(chain(loop, e === first));
  };
  for (const line of lines) if (!ends.has(key(line.a))) follow(line);
  lines.forEach(follow);
  return result;
};

function corner(a: Point, b: Point, c: Point) {
  const u0 = b.x - a.x,
    v0 = b.z - a.z;
  const u1 = c.x - b.x,
    v1 = c.z - b.z;
  const l0 = Math.max(0.00001, Math.hypot(u0, v0)),
    l1 = Math.max(0.00001, Math.hypot(u1, v1));
  const tx = u0 / l0,
    tz = v0 / l0,
    fx = u1 / l1,
    fz = v1 / l1;
  const scale = Math.max(0.126, 1 + tx * fx + tz * fz);
  return {
    nx: -(tz + fz) / scale,
    nz: (tx + fx) / scale,
    turn: Math.atan2(tx * fz - tz * fx, tx * fx + tz * fz),
  };
}

// Miter a coarser outer edge. Some inside corners have cross sections
// less than a centimetre apart, closer than the width of a single post.
function controls(path: Shoulder[], turns: readonly number[]) {
  const kept = path.map((_, i) => i);
  for (let j = 0; j < kept.length && kept.length > 3;) {
    const a = kept[j]!,
      b = kept[(j + 1) % kept.length]!;
    if (Math.hypot(path[a]!.x - path[b]!.x, path[a]!.z - path[b]!.z) >= 1.52) {
      j++;
      continue;
    }
    kept.splice(Math.abs(turns[a]!) > Math.abs(turns[b]!) ? (j + 1) % kept.length : j, 1);
    j = Math.max(0, j - 1);
  }
  return kept;
}

const rimWidth = 0.48;
export function frames(path: Shoulder[]) {
  const n = path.length;
  if (!path.at(-1)?.length) return path.map((p) => ({ ...p, nx: -p.tz, nz: p.tx }));
  const arc = path.map((p, i) => corner(path[(i + n - 1) % n]!, p, path[(i + 1) % n]!));
  const kept = controls(
    path,
    arc.map((v) => v.turn),
  );
  const l = kept.length;
  const tips = kept.map((i, j) =>
    corner(path[kept[(j + l - 1) % l]!]!, path[i]!, path[kept[(j + 1) % l]!]!),
  );
  const rim = path.map((p, i) => ({ ...p, nx: arc[i]!.nx, nz: arc[i]!.nz }));
  // Return to the original stations so each rail course and its supports
  // agree with the skirt over banked and stepped sections.
  for (let j = 0; j < l; j++) {
    const a = kept[j]!,
      b = kept[(j + 1) % l]!,
      pa = path[a]!,
      pb = path[b]!,
      na = tips[j]!,
      nb = tips[(j + 1) % l]!;
    let total = 0;
    for (let i = a; i !== b; i = (i + 1) % n) total += path[i]!.length;
    let pos = 0;
    for (let i = a; i !== b; i = (i + 1) % n) {
      const p = rim[i]!,
        t = pos / total;
      p.nx =
        (pa.x + rimWidth * na.nx + (pb.x + rimWidth * nb.nx - pa.x - rimWidth * na.nx) * t - p.x) /
        rimWidth;
      p.nz =
        (pa.z + rimWidth * na.nz + (pb.z + rimWidth * nb.nz - pa.z - rimWidth * na.nz) * t - p.z) /
        rimWidth;
      pos += p.length;
    }
  }
  // A cusp can put the displacement parallel to a short shoulder.
  for (let i = 0; i < n; i++) {
    const a = rim[i]!,
      b = rim[(i + 1) % n]!;
    const reach = Math.min(a.nz * a.tx - a.nx * a.tz, b.nz * a.tx - b.nx * a.tz);
    if (reach < 0.164) {
      const d = 0.164 - reach;
      for (const p of [a, b]) {
        p.nx -= a.tz * d;
        p.nz += a.tx * d;
      }
    }
  }
  return rim;
}
