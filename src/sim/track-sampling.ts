import { asMeters, asRadians, type Meters, type Radians } from '@shared/branded';
import type { SurfaceType, Vec3 } from '@shared/types';
export interface SplineSample {
  readonly t: number;
  readonly s: Meters;
  readonly position: Vec3;
  readonly forward: Vec3;
  readonly right: Vec3;
  readonly up: Vec3;
  readonly width: Meters;
  readonly bank: Radians;
  readonly slope: number;
  readonly curvature: number;
  readonly surface: SurfaceType;
  readonly surfaceWeights: Readonly<Record<SurfaceType, number>>;
}

export const vecLen = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);

export const vecNormalize = (a: Vec3, fallback: Vec3): Vec3 => {
  const len = vecLen(a);
  if (len < 1e-6) return fallback;
  return { x: a.x / len, y: a.y / len, z: a.z / len };
};

export const vecCross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const interpolateSampleAtS = (
  samples: readonly SplineSample[],
  s: number,
  wrapLength?: number,
): SplineSample => {
  const last = samples[samples.length - 1]!;
  if (samples.length < 2) return last;

  const length = wrapLength ?? (last.s as number);
  let clampedS = s;
  if (wrapLength !== undefined && length > 0) {
    clampedS = ((s % length) + length) % length;
  } else {
    clampedS = Math.max(0, Math.min(length, s));
  }

  let lo = 0;
  let hi = samples.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if ((samples[mid]!.s as number) <= clampedS) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const a = samples[lo]!;
  const b = samples[hi]!;
  const span = Math.max(1e-6, (b.s as number) - (a.s as number));
  const u = Math.max(0, Math.min(1, (clampedS - (a.s as number)) / span));

  const forward = vecNormalize(
    {
      x: lerp(a.forward.x, b.forward.x, u),
      y: lerp(a.forward.y, b.forward.y, u),
      z: lerp(a.forward.z, b.forward.z, u),
    },
    a.forward,
  );
  const right = vecNormalize(
    {
      x: lerp(a.right.x, b.right.x, u),
      y: lerp(a.right.y, b.right.y, u),
      z: lerp(a.right.z, b.right.z, u),
    },
    a.right,
  );
  const up = vecNormalize(vecCross(right, forward), a.up);

  const surfaceWeights: Record<SurfaceType, number> = {
    asphalt: lerp(a.surfaceWeights.asphalt, b.surfaceWeights.asphalt, u),
    dirt: lerp(a.surfaceWeights.dirt, b.surfaceWeights.dirt, u),
    turf: lerp(a.surfaceWeights.turf, b.surfaceWeights.turf, u),
    shallow_water: lerp(a.surfaceWeights.shallow_water, b.surfaceWeights.shallow_water, u),
    stairs: lerp(a.surfaceWeights.stairs, b.surfaceWeights.stairs, u),
  };

  return {
    t: lerp(a.t, b.t, u),
    s: asMeters(clampedS),
    position: {
      x: lerp(a.position.x, b.position.x, u),
      y: lerp(a.position.y, b.position.y, u),
      z: lerp(a.position.z, b.position.z, u),
    },
    forward,
    right,
    up,
    width: asMeters(lerp(a.width, b.width, u)),
    bank: asRadians(lerp(a.bank, b.bank, u)),
    slope: lerp(a.slope, b.slope, u),
    curvature: lerp(a.curvature, b.curvature, u),
    surface: u < 0.5 ? a.surface : b.surface,
    surfaceWeights,
  };
};

export const trackToWorldPos = (sample: SplineSample, d: number): Vec3 => ({
  x: sample.position.x + sample.right.x * d,
  y: sample.position.y + sample.right.y * d,
  z: sample.position.z + sample.right.z * d,
});
