import {
  buildWorldSnapshot,
  createInitialSimState,
  stepRaceFrame,
  type CompiledTrack,
} from '@sim/index';
import { betweenFrames } from './between-frames';
import type { GhostRecord } from './ghost-store';
import { legacyRun, type GhostPose } from './legacy-run';

// This world owns no Rapier bodies, ranking UI, storage or event consumers.
// Only the old runner and the field influencing her pose leave the closure.
export function createPlayback(ghost: GhostRecord | null, track: CompiledTrack) {
  if (!ghost || ghost.stageId !== track.id) return;
  const tape = ghost.personal;
  let fallback: ReturnType<typeof legacyRun> | undefined;
  let next = tape
    ? createInitialSimState({ track, seed: tape.seed, playerLoadout: tape.kit, rivalCount: 7 })
    : null;
  let prev = next,
    index = 0;
  return (tick: number, alpha: number, seconds: number, pose: GhostPose) => {
    if (seconds >= ghost.bestTimeSec) return;
    if (tape && next && prev) {
      while (next.tick < tick && !next.raceFinished) {
        while (tape.changes[index + 1] && tape.changes[index + 1]!.start <= next.tick) index++;
        prev = next;
        next = stepRaceFrame(next, tape.changes[index]!.input, track).nextState;
        // A physics update can invalidate old inputs. Never move the PB to
        // another route or replace an earned time when that happens.
        if (next.tick % 6 === 0) {
          const saved = ghost.samples[next.tick / 6];
          const p = next.runners[0]!.worldPos;
          if (!saved || Math.hypot(p.x - saved.x, p.y - saved.y, p.z - saved.z) > 0.01) {
            next = null;
            break;
          }
        }
      }
      if (next?.tick === tick) {
        const { runners: field } = betweenFrames(prev, buildWorldSnapshot(next, track, []), alpha);
        return { player: field[0]!, field, knownKit: true };
      }
    }
    fallback ??= legacyRun(track, ghost);
    return fallback(seconds, pose);
  };
}
