import type { ReplayTape, StageId, Vec3 } from '@shared/index';
import { SIM_DT } from '@sim/constants';

export interface GhostRecord {
  readonly stageId: StageId;
  readonly bestTimeSec: number;
  readonly savedAtIso: string;
  /** Compact 10Hz sampled ghost track positions + yaw for lightweight localStorage persistence */
  readonly samples: readonly { x: number; y: number; z: number; yaw: number }[];
}

const keyForStage = (stageId: StageId): string => `project-stride:pb:${stageId}`;

export const loadGhostRecord = (stageId: StageId): GhostRecord | null => {
  try {
    const raw = localStorage.getItem(keyForStage(stageId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GhostRecord>;
    if (
      typeof parsed.bestTimeSec !== 'number' ||
      !Array.isArray(parsed.samples)
    ) {
      return null;
    }
    return {
      stageId,
      bestTimeSec: parsed.bestTimeSec,
      savedAtIso: typeof parsed.savedAtIso === 'string' ? parsed.savedAtIso : '',
      samples: parsed.samples,
    };
  } catch {
    return null;
  }
};

export const saveGhostRecord = (
  stageId: StageId,
  bestTimeSec: number,
  samples: readonly { x: number; y: number; z: number; yaw: number }[],
): void => {
  try {
    const record: GhostRecord = {
      stageId,
      bestTimeSec,
      savedAtIso: new Date().toISOString(),
      samples,
    };
    localStorage.setItem(keyForStage(stageId), JSON.stringify(record));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
};

export const sampleGhostPoseAtTime = (
  ghost: GhostRecord | null,
  elapsedSec: number,
): { pos: Vec3; yaw: number; phase: number } | null => {
  if (!ghost || ghost.samples.length === 0) return null;
  const fIdx = elapsedSec * 10; // sampled at 10Hz
  const i0 = Math.min(ghost.samples.length - 1, Math.max(0, Math.floor(fIdx)));
  const i1 = Math.min(ghost.samples.length - 1, i0 + 1);
  const u = Math.max(0, Math.min(1, fIdx - i0));
  const a = ghost.samples[i0]!;
  const b = ghost.samples[i1]!;
  return {
    pos: {
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u,
      z: a.z + (b.z - a.z) * u,
    },
    yaw: a.yaw + (b.yaw - a.yaw) * u,
    phase: elapsedSec * 14,
  };
};

export const computeTapeFinishTimeSec = (tape: ReplayTape): number =>
  tape.finalPlayerTimeSec ?? (tape.totalTicks as number) * SIM_DT;
