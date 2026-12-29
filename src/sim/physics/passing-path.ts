import { MAIN_BRANCH_ID, type BranchId } from '@shared/branded';
import type { Vec3 } from '@shared/types';
import { SIM_DT } from '../constants';
import type { RunnerState } from '../state';
import {
  sampleTrackAt,
  trackToWorldPos,
  type CompiledTrack,
  type SplineSample,
} from '../track-math';
import { FORK_FRACTION } from '../tread';

// Work from the end of a swing back towards the next simulation tick.
export const HORIZONS = [0.58, 0.36, 0.18, 0.082, SIM_DT] as const;
export const NEXT = HORIZONS.length - 1;
export const SUPPORT = 2;
export const clamp = (x: number, min: number, max: number) => Math.max(min, Math.min(max, x));
export const limit = (x: number, max: number) => clamp(x, -max, max);

type Axes = Pick<SplineSample, 'forward' | 'right'>;

// Project onto the bisector of the two lane tangents. An inside bend
// can halve the actual spacing between two runners with the same Δs.
export function project(a: Axes, b: Axes, from: Vec3, to: Vec3, axis: keyof Axes) {
  return (
    (to.x - from.x) * 0.5 * (a[axis].x + b[axis].x) +
    (to.z - from.z) * 0.5 * (a[axis].z + b[axis].z)
  );
}

export const along = (a: SplineSample, b: SplineSample, d: number, otherD: number) =>
  project(a, b, trackToWorldPos(a, d), trackToWorldPos(b, otherD), 'forward');

export const across = (a: SplineSample, b: SplineSample) =>
  project(a, b, a.position, b.position, 'right');

// A shoe can reach past the junction one step before its owner's hips.
function roadStation(track: CompiledTrack, id: BranchId, s: number) {
  const branch = track.branches.get(id);
  if (branch && s < 0) return { id: MAIN_BRANCH_ID, s: branch.forkS + s };
  if (branch && s > branch.length)
    return { id: MAIN_BRANCH_ID, s: s - branch.length + branch.mergeS };
  return { id, s };
}

export function pathSample(track: CompiledTrack, id: BranchId, s: number) {
  const road = roadStation(track, id, s);
  return sampleTrackAt(track, road.id, road.s);
}

// Stair distances are local to the road the foot is about to touch.
export function footPath(track: CompiledTrack, id: BranchId, s: number) {
  const road = roadStation(track, id, s);
  const lane = track.branches.get(road.id)?.samples ?? track.samples;
  const target = sampleTrackAt(track, road.id, road.s);
  return { lane, target, branchId: road.id };
}

export function predict(track: CompiledTrack, r: RunnerState, time: number, d: number) {
  const s = r.s + time * r.speed;
  if (r.branchId === MAIN_BRANCH_ID) {
    for (const branch of track.branchList) {
      if (r.s >= branch.forkS || s < branch.forkS) continue;
      const fork = sampleTrackAt(track, r.branchId, branch.forkS);
      if (d * branch.side > fork.width * FORK_FRACTION)
        return sampleTrackAt(track, branch.id, s - branch.forkS);
    }
  }
  return pathSample(track, r.branchId, s);
}

const rail = (sample: SplineSample) => sample.width * 0.5 - 0.52;

// All mutable numbers here belong to this step's local solve. Nothing is
// kept between ticks except the returned occupied line in RunnerState.
export function planPath(track: CompiledTrack, r: RunnerState) {
  const d = r.avoidance?.d ?? r.d;
  const velocity = r.avoidance?.velocity ?? r.lateralVel;
  const offset = r.avoidance?.offset ?? 0;
  const edge = rail(sampleTrackAt(track, r.branchId, r.s));
  // Keep the set pose planted. Recover the commanded line over the next step.
  const maxSpeed = track.metric.kind === 'metre'
    ? Math.min(track.metric.turnSpeed, r.speed * 0.42)
    : Math.min(8.13, 0.055 + 0.037 * r.speed * r.speed);
  const error = limit(r.d + 0.222 * r.lateralVel, edge) - d;
  const desired = limit(limit(error * 6.6, Math.sqrt(58 * Math.abs(error))), maxSpeed);
  const samples = HORIZONS.map((time) => {
    const road = predict(track, r, time, r.d + time * r.lateralVel);
    const half = rail(road);
    const accel = r.isPlayer
      ? limit((track.metric.turnSpeed * r.steerSmoothed - velocity) * 4.4, 31)
      : limit((desired - velocity) / time, 34);
    const speed = r.isPlayer
      ? velocity + (time === SIM_DT ? 1 : 0.32) * accel * time
      : limit(velocity + accel * time, maxSpeed);
    const request = limit(d + speed * time, half);
    const reach = maxSpeed * time;
    return {
      time,
      road,
      half,
      request,
      x: request,
      low: limit(d - reach, half),
      high: limit(d + reach, half),
    };
  });
  return { r, d, velocity, offset, target: 0, next: Number(offset), edge, samples };
}

export type Path = ReturnType<typeof planPath>;
