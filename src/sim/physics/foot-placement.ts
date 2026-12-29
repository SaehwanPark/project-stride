import { clampRatio01, type BranchId } from '@shared/branded';
import type { StrideLoad, TreadGoal } from '@shared/snapshot';
import type { RunnerState } from '../state';
import type { RaceMetric } from '../course-scale';
import { footprint, isolStride, stepHeading } from '../isol-stride';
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

// Outside a bend the hips travel farther than the centreline. Locate the
// strike inside the actual station and lateral intervals of this tick.
// The visible foot uses the same fractional speed, turn and load.
export function metreStrike(
  runner: RunnerState,
  metric: Extract<RaceMetric, { kind: 'metre' }>,
  next: {
    s: number;
    d: number;
    speed: number;
    lateralVel: number;
    phase: number;
    load: StrideLoad;
    lean: number;
    brace: boolean;
    side: number;
  },
) {
  const phase = Math.floor(next.phase / Math.PI) * Math.PI;
  const t = clampRatio01((phase - runner.stridePhase) / (next.phase - runner.stridePhase));
  const at = (a: number, b: number) => a + t * (b - a);
  const speed = at(runner.speed, next.speed);
  const turn = stepHeading(speed, at(runner.lateralVel, next.lateralVel), phase, metric);
  const gait = isolStride(
    speed,
    runner.stats.style.tag,
    {
      ...next.load,
      brake: clampRatio01(at(runner.strideLoad?.brake ?? 0, next.load.brake)),
      fatigue: clampRatio01(at(runner.strideLoad?.fatigue ?? 0, next.load.fatigue)),
    },
    metric,
  );
  const width = gait.width + (next.brace ? 0.12 * Math.abs(at(runner.leanAngle, next.lean)) : 0);
  const mark = footprint(gait.lead, next.side * width, turn);
  return { turn, s: at(runner.s, next.s) + mark.advance, d: at(runner.d, next.d) + mark.across };
}
