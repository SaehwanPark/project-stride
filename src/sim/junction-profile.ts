import type { Vec3 } from '@shared/index';
import { lerp } from './track-sampling';
import { TREAD_METERS } from './tread';

export interface Join {
  readonly start: number;
  readonly end: number;
  readonly side: -1 | 1;
  readonly divider: readonly Vec3[];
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
