import type { Vec3 } from '@shared/index';
import { interpolateSampleAtS, lerp, trackToWorldPos, type SplineSample } from './track-sampling';
import { surfaceBands, TREAD_METERS } from './tread';

export interface Join {
  readonly start: number;
  readonly end: number;
  readonly side: -1 | 1;
  readonly divider: readonly Vec3[];
  readonly rim?: readonly Vec3[];
  readonly mainStart: number;
  readonly mainSpan: number;
  readonly nose: 'start' | 'end';
}

export const along = (a: Vec3, b: Vec3, t: number): Vec3 => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  z: lerp(a.z, b.z, t),
});

const area = (a: Vec3, b: Vec3, c: Vec3) => (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);

// A tight bend can double the inside shoulder back over itself. Test the
// two indexed faces, keeping both ends fixed and as much curvature as possible.
export function outerRim(join: Join, points: readonly Vec3[]) {
  const { divider, side } = join;
  const start = points[0],
    end = points.at(-1);
  if (!start || !end) return points;
  for (let k = 0; k <= 12; k++) {
    const rim = k
      ? points.map((v, i) => along(v, along(start, end, i / (points.length - 1)), k / 12))
      : points;
    const forward = rim.every((p, i) => {
      if (!i) return true;
      const a = divider[i - 1],
        b = rim[i - 1],
        c = divider[i];
      if (!a || !b || !c) return false;
      return side === 1
        ? area(b, a, p) < -0.01 && area(a, c, p) < -0.01
        : area(a, b, c) < -0.01 && area(b, p, c) < -0.01;
    });
    if (forward) return rim;
  }
  return points;
}

const sample = (points: readonly Vec3[], t: number) => {
  const f = t * (points.length - 1);
  const i = Math.floor(f);
  // A valid junction has at least three cross sections. t is clamped to [0, 1].
  return along(points[i]!, points[Math.min(i + 1, points.length - 1)]!, f - i);
};

// A shortcut can narrow before it curves away. At each cross-section
// trace the outside of the union, including the wider main-road shoulder.
function branchRim(road: Join, path: readonly SplineSample[], cut: readonly SplineSample[]) {
  const side = road.side;
  const edge = road.divider.map((_, i) => {
    const p = interpolateSampleAtS(path, lerp(road.start, road.end, i / (road.divider.length - 1)));
    return trackToWorldPos(p, (side * p.width) / 2);
  });
  return (lane: Join) =>
    lane.divider.map((_, i) => {
      const t = i / (lane.divider.length - 1);
      const p = interpolateSampleAtS(cut, lerp(lane.start, lane.end, t));
      const from = p.position;
      let outside = trackToWorldPos(p, (side * p.width) / 2);
      for (let j = 1; j < edge.length; j++) {
        const a = edge[j - 1]!,
          b = edge[j]!;
        const u = area(from, outside, a),
          v = area(from, outside, b);
        if (u * v > 0 || Math.abs(u - v) < 1e-9) continue;
        const hit = along(a, b, u / (u - v));
        const dx = hit.x - outside.x,
          dz = hit.z - outside.z;
        if (side * (dx * p.right.x + dz * p.right.z) > 0) outside = hit;
      }
      return outside;
    });
}

// A material can change on just one road inside the fork. Insert that
// cross-section on both sides so the water film, bed and dry lane share
// the exact same edge. Each road still uses its own arc-length stations.
export function splitSurfaces(
  main: Join,
  branch: Join,
  path: readonly SplineSample[],
  cut: readonly SplineSample[],
) {
  const ends = (join: Join, lane: readonly SplineSample[]) => {
    const span = join.end - join.start;
    return surfaceBands(lane)
      .map((band) => band[0]!.s)
      .filter((s) => s > join.start && s < join.end)
      .map((s) => ({ t: (s - join.start) / span, s }));
  };
  const roadBreaks = ends(main, path);
  const cutBreaks = ends(branch, cut);
  const times = [...roadBreaks, ...cutBreaks].map((p) => p.t);
  const rim = branchRim(main, path, cut);
  if (!times.length) return [{ main, branch: { ...branch, rim: rim(branch) } }];
  const stops = [...new Set([0, 1, ...times])].sort((x, y) => x - y);
  return stops.slice(1).map((to, i) => {
    const from = stops[i]!;
    const n = Math.ceil((to - from) * (main.divider.length - 1));
    const divider = Array.from({ length: n + 1 }, (_, k) =>
      sample(main.divider, k === n ? to : lerp(from, to, k / n)),
    );
    const portion = (join: Join, boundaries: typeof roadBreaks) => {
      const at = (t: number) =>
        boundaries.find((p) => p.t === t)?.s ?? lerp(join.start, join.end, t);
      return {
        ...join,
        start: from === 0 ? join.start : at(from),
        end: to === 1 ? join.end : at(to),
        divider,
      };
    };
    const lane = portion(branch, cutBreaks);
    return { main: portion(main, roadBreaks), branch: { ...lane, rim: rim(lane) } };
  });
}

// Both halves must use the same number, phase and height of risers even
// though their own arc lengths differ. The end rows meet adjacent full strips.
export function fanSteps(
  join: Join,
  rim: readonly Vec3[],
  row: (t: number, shared: Vec3, outer: Vec3, v: number) => void,
) {
  const { mainStart, mainSpan, divider } = join;
  const emit = (t: number, center: number, v: number) => {
    const step = (points: readonly Vec3[]) => ({
      ...sample(points, t),
      y: sample(points, center).y,
    });
    row(t, step(divider), step(rim), v / 16);
  };
  for (let k = Math.floor(mainStart / TREAD_METERS); k * TREAD_METERS < mainStart + mainSpan; k++) {
    const a = Math.max(0, (k * TREAD_METERS - mainStart) / mainSpan);
    const b = Math.min(1, ((k + 1) * TREAD_METERS - mainStart) / mainSpan);
    const center = (a + b) * 0.5;
    emit(a, a === 0 ? 0 : center, k + 0.02);
    emit(b, b === 1 ? 1 : center, k + 0.93);
  }
}
