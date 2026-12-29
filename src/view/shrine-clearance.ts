import { MAIN_BRANCH_ID } from '@shared/branded';
import { sampleTrackAtNormalizedT, type CompiledTrack } from '@sim/track-math';

// Additional metres beyond the main verge occupied by the outside of a
// shortcut. The steps and the main path can share a landing, then separate
// by a whole road width. Measure across each fixture's longitudinal extent.
export function shrineClearance(track: CompiledTrack, t: number, side: number, depth: number) {
  if (track.metric.kind !== 'metre') return 0;
  const cut = track.branchList.find((b) => b.side === side && b.forkT <= t && t <= b.mergeT);
  if (!cut) return 0;
  const { position: p, right, forward, width } = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, t);
  let extra = 0;
  for (const s of cut.samples) {
    const offset = side * s.width * 0.5;
    const x = s.position.x - p.x + offset * s.right.x;
    const z = s.position.z - p.z + offset * s.right.z;
    if (Math.abs(x * forward.x + z * forward.z) > depth + 1) continue;
    const across = (x * right.x + z * right.z) * side;
    extra = Math.max(extra, across - width * 0.5);
  }
  return extra;
}
