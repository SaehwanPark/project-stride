import { asMeters, type SurfaceType, type Vec3 } from '@shared/index';
import type { CompiledBranch } from './track-math';
import type { RaceMetric } from './course-scale';
import {
  interpolateSampleAtS,
  lerp,
  trackToWorldPos,
  vecCross,
  vecLen,
  vecNormalize,
  type SplineSample,
} from './track-sampling';
import { along, outerRim, fanSteps, splitSurfaces, type Join } from './junction-profile';
import { DECK_LIFT, FORK_FRACTION, deckStrip, surfaceBands } from './tread';

type Lane = readonly SplineSample[];
type Side = -1 | 1;
export type Deck = ReturnType<typeof deckStrip> & {
  readonly surface: SurfaceType;
  readonly branch: boolean;
  readonly seamSide?: Side;
  readonly seamU?: readonly number[];
};

const edge = (point: SplineSample, side: number) =>
  trackToWorldPos(point, point.width * side * 0.5);
// The untimed stadium connector begins on the last timing line. Match both
// endpoints exactly so the final footfall can hit either adjacent triangle.
export const serviceRoad = (path: Lane): SplineSample[] => {
  const last = path.at(-1)!;
  const first = path[0]!;
  const a = last.position;
  const d = first.position;
  const delta = (p: Vec3, q: Vec3) => ({ x: p.x - q.x, y: p.y - q.y, z: p.z - q.z });
  const gap = vecLen(delta(d, a));
  if (gap < 4) return [];
  const control = (sample: SplineSample, distance: number) => ({
    x: sample.position.x + distance * sample.forward.x,
    y: sample.position.y + distance * sample.forward.y,
    z: sample.position.z + distance * sample.forward.z,
  });
  const b = control(last, gap * 0.47);
  const c = control(first, -gap * 0.47);
  const samples: SplineSample[] = [{ ...last, t: 0, s: asMeters(0) }];
  for (let i = 1; i <= 40; i++) {
    const t = i / 40;
    const mid = along(b, c, t);
    const p = along(along(a, b, t), mid, t);
    const q = along(mid, along(c, d, t), t);
    const position = i === 40 ? d : along(p, q, t);
    const prev = samples[i - 1]!;
    const s = asMeters(prev.s + vecLen(delta(position, prev.position)));
    const forward = vecNormalize(delta(q, p), prev.forward);
    const right = vecNormalize(vecCross(forward, { x: 0, y: 1, z: 0 }), prev.right);
    samples.push(
      i === 40
        ? { ...first, t, s }
        : {
            ...first,
            t,
            s,
            position,
            forward,
            right,
            up: vecCross(right, forward),
            width: asMeters(lerp(last.width, first.width, t)),
          },
    );
  }
  return samples;
};

// Find the nose of the fork where the two inside shoulders meet in plan.
// Sample locally so a nearby overpass or a later turn cannot become the join.
const nose = (main: (s: number) => Vec3, branch: (s: number) => Vec3, limit: number) => {
  const rim = Array.from({ length: limit + 1 }, (_, i) => main(i));
  const inner = Array.from({ length: limit + 1 }, (_, i) => branch(i));
  for (let i = 1; i <= limit; i++) {
    const a = rim[i - 1]!,
      b = rim[i]!;
    const ux = b.x - a.x,
      uz = b.z - a.z;
    for (let j = 1; j <= limit; j++) {
      const c = inner[j - 1]!,
        d = inner[j]!;
      const vx = d.x - c.x,
        vz = d.z - c.z;
      const det = ux * vz - uz * vx;
      if (Math.abs(det) < 1e-6) continue;
      const t = ((c.x - a.x) * vz - (c.z - a.z) * vx) / det;
      const u = ((c.x - a.x) * uz - (c.z - a.z) * ux) / det;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return [i - 1 + t, j - 1 + u] as const;
    }
  }
  return null;
};

const junction = (path: Lane, branch: CompiledBranch, direction: Side, metric: RaceMetric) => {
  const start = direction > 0 ? branch.forkS : branch.mergeS;
  const local = direction > 0 ? 0 : branch.length;
  const side = branch.side;
  const main = (s: number) => interpolateSampleAtS(path, start + s * direction);
  const cut = (s: number) => interpolateSampleAtS(branch.samples, local + s * direction);
  const meeting = nose(
    (s) => edge(main(s), side),
    (s) => edge(cut(s), -side),
    Math.floor(Math.min(48, branch.length * 0.45, (branch.mergeS - branch.forkS) * 0.45)),
  );
  if (!meeting) return null;
  const [a, b] = meeting;
  const steps = Math.ceil(Math.max(a, b) * 2);
  if (steps < 2) return null;
  const divider: Vec3[] = [];
  const mainSurface = main(0).surface;
  const branchSurface = cut(0).surface;
  // Dry or flooded strips can share a divider across material changes.
  // A staircase still needs matching risers for the entire junction.
  const uniform = metric.kind === 'tour' || mainSurface === 'stairs' || branchSurface === 'stairs';
  for (let i = 0; i <= steps; i++) {
    const t = i / steps,
      m = main(a * t),
      s = cut(b * t);
    if (
      (m.surface === 'stairs') !== (s.surface === 'stairs') ||
      (m.surface === 'stairs' && (direction > 0 || !uniform)) ||
      (uniform && (m.surface !== mainSurface || s.surface !== branchSurface))
    )
      return null;
    divider.push(along(edge(m, side), edge(s, -side), 0.5 - FORK_FRACTION));
  }
  if (direction < 0) divider.reverse();
  const join = (s: number, span: number, side: Side): Join => ({
    start: Math.min(s, s + direction * span),
    end: Math.max(s, s + direction * span),
    side,
    divider,
    mainStart: Math.min(start, start + direction * a),
    mainSpan: a,
    nose: direction === 1 ? 'end' : 'start',
  });
  return { main: join(start, a, side), branch: join(local, b, side === 1 ? -1 : 1) };
};

const halfDeck = (path: Lane, join: Join, branch: boolean): Deck => {
  const vertices: number[] = [],
    indices: number[] = [],
    rows: number[] = [],
    stations: number[] = [],
    seamU: number[] = [];
  const surface = interpolateSampleAtS(path, (join.start + join.end) / 2).surface;
  const at = (t: number) => lerp(join.start, join.end, t);
  const last = join.divider.length - 1;
  const rim = outerRim(
    join,
    join.rim ?? join.divider.map((_, i) => edge(interpolateSampleAtS(path, at(i / last)), -join.side)),
  );
  const row = (t: number, shared: Vec3, outer: Vec3, v: number) => {
    const lane = interpolateSampleAtS(path, at(t));
    const span = Math.hypot(shared.x - outer.x, shared.z - outer.z) / lane.width;
    seamU.push(join.side === 1 ? span : 1 - span);
    for (const p of join.side === 1 ? [outer, shared] : [shared, outer]) {
      vertices.push(p.x, p.y + DECK_LIFT, p.z);
    }
    const k = rows.length * 2;
    if (k) indices.push(k - 2, k - 1, k, k - 1, k + 1, k);
    stations.push(at(t));
    rows.push(v);
  };
  if (surface === 'stairs') fanSteps(join, rim, row);
  else {
    const repeat = surface === 'turf' ? 0.065 : 0.085;
    // outerRim keeps a point for every section, in the same order.
    join.divider.forEach((shared, i) => row(i / last, shared, rim[i]!, at(i / last) * repeat));
  }
  return { vertices, indices, rows, stations, branch, seamU, surface, seamSide: join.side };
};

const sections = (path: Lane, joins: Join[], branch: boolean): Deck[] => {
  const decks: Deck[] = [];
  const ordered = joins.sort((a, b) => a.start - b.start);
  for (const lane of surfaceBands(path)) {
    const surface = lane[0]!.surface;
    let start = lane[0]!.s as number;
    const end = lane.at(-1)!.s;
    const regular = (at: number) => {
      if (at - start < 1e-6) return;
      const interval = [
        { ...interpolateSampleAtS(path, start), surface },
        ...lane.filter((p) => p.s > start && p.s < at),
        { ...interpolateSampleAtS(path, at), surface },
      ];
      const strip = deckStrip(path, interval, branch);
      // Both continuing shoulders must meet the exact same 3D point, even on a bank.
      for (const join of ordered) {
        const entering = join.nose === 'start';
        if (entering ? at !== join.start : start !== join.end) continue;
        const p = join.divider.at(entering ? 0 : -1)!;
        const row = entering ? strip.vertices.length - 6 : 0;
        const k = row + (join.side === 1 ? 3 : 0);
        strip.vertices.splice(k, 3, p.x, p.y + DECK_LIFT, p.z);
        if (surface === 'stairs') {
          // The same lip is present twice at different heights in a vertical riser.
          const top = k + (entering ? -6 : 6);
          strip.vertices[top] = p.x;
          strip.vertices[top + 2] = p.z;
        }
        const outer = edge(interpolateSampleAtS(path, entering ? at : start), -join.side);
        strip.vertices[row + (join.side === 1 ? 1 : 4)] = outer.y + DECK_LIFT;
      }
      decks.push({ surface, branch, ...strip });
    };
    for (const join of ordered) {
      if (join.start < start || join.end > end) continue;
      regular(join.start);
      decks.push(halfDeck(path, join, branch));
      start = join.end;
    }
    regular(end);
  }
  return decks;
};

/** A common partition for display, contact queries and Rapier. Racing lines stay unchanged. */
export const courseDecks = (
  main: Lane,
  branches: readonly CompiledBranch[],
  metric: RaceMetric,
): Deck[] => {
  const joins: Join[] = [];
  const others: Deck[] = [];
  for (const branch of branches) {
    const local: Join[] = [];
    for (const direction of [1, -1] as const) {
      const joint = junction(main, branch, direction, metric);
      if (!joint || joins.some((j) => j.start < joint.main.end && j.end > joint.main.start))
        continue;
      const parts =
        metric.kind === 'metre'
          ? splitSurfaces(joint.main, joint.branch, main, branch.samples)
          : [joint];
      for (const part of parts) {
        joins.push(part.main);
        local.push(part.branch);
      }
    }
    others.push(...sections(branch.samples, local, true));
  }
  return [...sections(main, joins, false), ...others];
};
