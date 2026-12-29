import { MAIN_BRANCH_ID, type BranchId } from '@shared/branded';
import { SIM_DT } from '../constants';
import type { RunnerState } from '../state';
import { sampleTrackAt, trackToWorldPos, type CompiledTrack } from '../track-math';
import { FORK_FRACTION } from '../tread';

// Budget the whole 3D step. Lane changes spend some of that budget, and the
// outside of a curve costs more metres per unit of common race progress.
export function metreAdvance(
  track: CompiledTrack,
  runner: RunnerState,
  pace: number,
  desiredD: number,
) {
  const distance = pace * SIM_DT;
  const lateral = Math.max(-distance * 0.42, Math.min(distance * 0.42, desiredD - runner.d));
  const d = runner.d + lateral;
  const branch = track.branches.get(runner.branchId);
  const fork = branch
    ? undefined
    : track.branchList.find(
        (b) =>
          runner.s < b.forkS &&
          b.forkS - runner.s < 2 * distance &&
          d * b.side > sampleTrackAt(track, MAIN_BRANCH_ID, b.forkS).width * FORK_FRACTION,
      );

  const at = (advance: number) => {
    let s = runner.s + advance;
    let id: BranchId = runner.branchId;
    if (branch && s >= branch.length) {
      s = branch.mergeS + (s - branch.length);
      id = MAIN_BRANCH_ID;
    } else if (fork && s >= fork.forkS) {
      s -= fork.forkS;
      id = fork.id;
    }
    const road = sampleTrackAt(track, id, s);
    const half = road.width / 2 - 0.65;
    const lane = Math.max(-half, Math.min(half, d));
    const p = trackToWorldPos(road, lane);
    const a = runner.worldPos;
    const travelled = Math.hypot(p.x - a.x, p.y - a.y, p.z - a.z);
    return { s: road.s, branch: id, d: lane, travelled };
  };

  // The arc is monotone over one tick on both junctions. Refine in the
  // actual banked frame instead of estimating radius from smoothed curvature.
  let lo = 0;
  let hi = distance * 2;
  let result = at(hi);
  if (result.travelled <= distance) return result; // last partial tick at the line
  for (let i = 0; i < 20; i++) {
    const step = (lo + hi) / 2;
    result = at(step);
    if (Math.abs(result.travelled - distance) < 1e-9) break;
    if (result.travelled < distance) lo = step;
    else hi = step;
  }
  return result;
}
