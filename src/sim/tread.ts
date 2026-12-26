import type { Vec3 } from '@shared/index';
import { interpolateSampleAtS, trackToWorldPos, type SplineSample } from './track-math';

/** Arc length along the lane. Keep the race distance and speed on the authored spline. */
export const TREAD_METERS = 2.04;

export const treadCenter = (s: number) => (Math.floor(s / TREAD_METERS) + 0.5) * TREAD_METERS;

export const treadPoint = (
  samples: readonly SplineSample[],
  sample: SplineSample,
  lateral: number,
  center = treadCenter(sample.s),
): Vec3 => {
  const level = interpolateSampleAtS(samples, center);
  const position = trackToWorldPos(sample, lateral);
  return { ...position, y: level.position.y + level.right.y * lateral };
};
