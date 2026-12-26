import type { ReplayTape, StageId, Vec3 } from '@shared/index';
import { SIM_DT } from '@sim/constants';

export interface GhostSample extends Vec3 {
  readonly yaw: number;
  readonly phase?: number;
}

export interface GhostRecord {
  readonly stageId: StageId;
  readonly bestTimeSec: number;
  readonly savedAtIso: string;
  /** Compact 10Hz sampled ghost track positions + yaw for lightweight localStorage persistence */
  readonly samples: readonly GhostSample[];
  /** Earlier saves start at 0.1 s. New saves also include the starting position. */
  readonly startAt?: number;
}

const keyForStage = (stageId: StageId): string => `project-stride:pb:${stageId}`;

export const loadGhostRecord = (stageId: StageId): GhostRecord | null => {
  try {
    const raw = localStorage.getItem(keyForStage(stageId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<GhostRecord>;
    if (
      (parsed.stageId !== undefined && parsed.stageId !== stageId) ||
      typeof parsed.bestTimeSec !== 'number' ||
      !Number.isFinite(parsed.bestTimeSec) ||
      parsed.bestTimeSec <= 0 ||
      !Array.isArray(parsed.samples) ||
      !parsed.samples.every(
        (p: GhostSample) => p && [p.x, p.y, p.z, p.yaw, p.phase ?? 0].every(Number.isFinite),
      )
    ) {
      return null;
    }
    return {
      stageId,
      bestTimeSec: parsed.bestTimeSec,
      savedAtIso: typeof parsed.savedAtIso === 'string' ? parsed.savedAtIso : '',
      samples: parsed.samples,
      startAt: parsed.startAt === 0 ? 0 : 0.1,
    };
  } catch {
    return null;
  }
};

export const saveGhostRecord = (
  stageId: StageId,
  bestTimeSec: number,
  samples: readonly GhostSample[],
): void => {
  try {
    const record: GhostRecord = {
      stageId,
      bestTimeSec,
      savedAtIso: new Date().toISOString(),
      startAt: 0,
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
  if (!ghost || ghost.samples.length === 0 || elapsedSec >= ghost.bestTimeSec) return null;
  const fIdx = Math.max(0, (elapsedSec - (ghost.startAt ?? 0.1)) * 10);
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
    yaw: a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * u,
    phase:
      a.phase !== undefined && b.phase !== undefined
        ? a.phase + (b.phase - a.phase) * u
        : elapsedSec * 14,
  };
};

export const computeTapeFinishTimeSec = (tape: ReplayTape): number =>
  tape.finalPlayerTimeSec ?? (tape.totalTicks as number) * SIM_DT;
