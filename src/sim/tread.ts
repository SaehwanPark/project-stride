import type { Vec3 } from '@shared/index';
import { interpolateSampleAtS, trackToWorldPos, type SplineSample } from './track-sampling';

/** Arc length along the lane. Keep the race distance and speed on the authored spline. */
export const TREAD_METERS = 2.04;
export const DECK_LIFT = 0.02;
export const FORK_FRACTION = 0.16;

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

/** Each interval changes material where the simulation switches its nearest sample. */
export const surfaceBands = (samples: readonly SplineSample[]) => {
  const bands: SplineSample[][] = [];
  let lane: SplineSample[] = [];
  for (let i = 0; i < samples.length; i++) {
    const current = samples[i]!;
    const previous = samples[i - 1];
    if (previous && current.surface !== previous.surface) {
      const seam = interpolateSampleAtS(samples, (previous.s + current.s) / 2);
      lane.push(seam);
      bands.push(lane);
      lane = [{ ...seam, surface: current.surface }];
    }
    lane.push(current);
  }
  if (lane.length > 1) bands.push(lane);
  return bands;
};

// A single strip topology is consumed by Rapier and the renderer. Duplicate
// stations at a step edge form a vertical riser with no gap under the foot.
export const deckStrip = (
  samples: readonly SplineSample[],
  lane: readonly SplineSample[],
  branch: boolean,
) => {
  const vertices: number[] = [],
    indices: number[] = [],
    rows: number[] = [],
    stations: number[] = [];
  const length = samples[samples.length - 1]!.s;
  const row = (sample: SplineSample, v: number, center?: number) => {
    const x = Math.min(1, Math.max(0, (Math.min(sample.s, length - sample.s) - 11) / 17));
    const offset = branch ? DECK_LIFT - 0.004 * (1 - x * x * (3 - 2 * x)) : DECK_LIFT;
    for (const side of [-1, 1]) {
      const d = (side * sample.width) / 2;
      const p =
        center === undefined ? trackToWorldPos(sample, d) : treadPoint(samples, sample, d, center);
      vertices.push(p.x, p.y + offset, p.z);
    }
    stations.push(sample.s);
    rows.push(v);
    const b = vertices.length / 3 - 4;
    if (b >= 0) indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  };
  const surface = lane[0]!.surface;
  if (surface !== 'stairs') {
    // Subdivide changes of bank; a single diagonal across a wide strip
    // otherwise tilts the ground several centimetres away from its center.
    const repeat = surface === 'turf' ? 0.065 : 0.085;
    for (let i = 0; i < lane.length; i++) {
      const sample = lane[i]!;
      const end = lane[i + 1];
      row(sample, sample.s * repeat);
      if (!end) continue;
      const count = Math.ceil((Math.abs(end.right.y - sample.right.y) * sample.width) / 0.034);
      for (let j = 1; j < count; j++) {
        const s = sample.s + ((end.s - sample.s) * j) / count;
        row(interpolateSampleAtS(samples, s), s * repeat);
      }
    }
  } else {
    const first = lane[0]!.s;
    const last = lane[lane.length - 1]!.s;
    let i = Math.floor(first / TREAD_METERS);
    row(lane[0]!, i / 16);
    for (; i * TREAD_METERS < last; i++) {
      const center = (i + 0.5) * TREAD_METERS;
      const a = interpolateSampleAtS(samples, Math.max(first, i * TREAD_METERS));
      const b = interpolateSampleAtS(samples, Math.min(last, (i + 1) * TREAD_METERS));
      row(a, (i + 0.02) / 16, center);
      row(b, (i + 0.93) / 16, center);
    }
    row(lane[lane.length - 1]!, i / 16);
  }
  return { vertices, indices, rows, stations };
};

// Allow space for the entire sole behind the toe. An anchor on the very
// front of a descending step would leave the heel inside the previous riser.
export const stairLanding = (lane: readonly SplineSample[], sample: SplineSample) => {
  const local = sample.s % TREAD_METERS;
  const s = sample.s - local + Math.min(TREAD_METERS - 0.055, Math.max(0.23, local));
  const support = interpolateSampleAtS(lane, s);
  if (support.surface !== 'stairs') return sample;
  const norm = Math.hypot(support.forward.x, support.forward.z);
  if (norm < 0.001) return sample;
  const forward = { x: support.forward.x / norm, y: 0, z: support.forward.z / norm };
  const bank = support.right.y;
  const up = {
    x: bank * forward.z,
    y: Math.sqrt(Math.max(0, 1 - bank * bank)),
    z: -bank * forward.x,
  };
  return { ...support, forward, up };
};
