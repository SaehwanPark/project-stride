import type { BranchId } from '@shared/branded';
import type { TreadGoal } from '@shared/snapshot';
import type { CompiledTrack } from '../track-math';
import { interpolateSampleAtS } from '../track-sampling';
import { stairLanding } from '../tread';
import { footPath } from './passing-path';

export const lead = (length: number) => 0.11 + Math.min(0.42, 0.08 * length);

// A small speed change near a riser must not move the intended foot to
// another step in mid-flight. Replan if the route or reach changes.
const inReach = (goal: TreadGoal, road: ReturnType<typeof footPath>) =>
  goal.branchId === road.branchId && Math.abs(goal.s - road.target.s) < 0.36;

export function planTread(
  track: CompiledTrack,
  branch: BranchId,
  position: number,
  stridePhase: number,
  length: number,
  previous?: TreadGoal,
  reach = lead(length),
): TreadGoal | undefined {
  const halfCycle = Math.round(stridePhase / Math.PI);
  const phase = (stridePhase / Math.PI - halfCycle) * 0.5;
  const road = footPath(track, branch, position + reach - phase * length);
  if (previous?.halfCycle === halfCycle && inReach(previous, road)) return previous;
  if (road.target.surface !== 'stairs') return;
  return { halfCycle, branchId: road.branchId, s: road.target.s };
}

// Simulation events and the interpolated ankle use the same local distance.
export function placement(track: CompiledTrack, branch: BranchId, s: number, goal?: TreadGoal) {
  const road = footPath(track, branch, s);
  const { lane, target } = road;
  const mark = goal && inReach(goal, road) ? interpolateSampleAtS(lane, goal.s) : target;
  const landing = mark.surface === 'stairs' ? stairLanding(lane, mark) : mark;
  return { lane, landing, branch: road.branchId, advance: landing.s - target.s };
}
