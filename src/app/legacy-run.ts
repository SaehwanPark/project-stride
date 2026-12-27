import {
  asMeters,
  asMps,
  asRadians,
  MAIN_BRANCH_ID,
  type RunnerSnapshot,
  type Vec3,
} from '@shared/index';
import {
  buildWorldSnapshot,
  createInitialSimState,
  DEFAULT_LOADOUT,
  type CompiledTrack,
} from '@sim/index';
import { floorContact } from '@sim/ground';
import type { GhostRecord } from './ghost-store';

export interface GhostPose {
  readonly pos: Vec3;
  readonly yaw: number;
  readonly phase: number;
}

// Older records carry no shoe, bank, branch or opponent information. Keep the
// recorded path exactly. Orient the neutral figure on the closest course deck.
export function legacyRun(track: CompiledTrack, ghost: GhostRecord) {
  const start = createInitialSimState({
    track,
    seed: 0,
    playerLoadout: ghost.personal?.kit ?? DEFAULT_LOADOUT,
    rivalCount: 0,
  });
  const plain = buildWorldSnapshot(start, track, []).runners[0]!;
  const lanes = [{ id: MAIN_BRANCH_ID, samples: track.samples }, ...track.branchList];
  return (t: number, { pos, yaw, phase }: GhostPose) => {
    let best = Infinity,
      branchId = MAIN_BRANCH_ID,
      sample = track.samples[0]!;
    for (const lane of lanes)
      for (const p of lane.samples) {
        const d =
          (p.position.x - pos.x) ** 2 + (p.position.z - pos.z) ** 2 + (p.position.y - pos.y) ** 2;
        if (d >= best) continue;
        best = d;
        branchId = lane.id;
        sample = p;
      }
    const { position, right, up, forward, bank, s, slope } = sample;
    const along = (a: Vec3) =>
      (pos.x - position.x) * a.x + (pos.y - position.y) * a.y + (pos.z - position.z) * a.z;
    const i = Math.max(
      0,
      Math.min(ghost.samples.length - 2, Math.floor((t - (ghost.startAt ?? 0.1)) * 10)),
    );
    const a = ghost.samples[i]!,
      b = ghost.samples[i + 1] ?? a;
    const stride = 10 * Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    const ground = floorContact(track.floor, pos);
    const player: RunnerSnapshot = {
      ...plain,
      worldPos: pos,
      headingYaw: asRadians(yaw),
      stridePhase: asRadians(phase),
      branchId,
      s,
      d: asMeters(along(right)),
      right,
      up,
      forward,
      bankAngle: bank,
      slope,
      surface: ground?.surface ?? sample.surface,
      groundHeight: asMeters(ground?.height ?? pos.y),
      speed: asMps(stride),
    };
    return { player, field: [player], knownKit: !!ghost.personal };
  };
}
