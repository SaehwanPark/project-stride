import { MathUtils } from 'three';
import { SLINGSHOT_TICKS, ZONE_TICKS, type RunnerSnapshot } from '@shared/index';
import { zoneMotion } from '../effort-motion';

const { smoothstep } = MathUtils;

export interface Drive {
  kind: 'exit' | 'slingshot' | 'spurt' | 'zone';
  compression: number;
  extension: number;
  release: number;
  remainingTicks?: number;
}

// Pose and air use the same contact clock. Neither accumulates state across
// a camera cut. The first exit step and the ZONE push can fall on either foot.
export function readDrive(r: RunnerSnapshot, time: number): Drive | null {
  if (r.finishTick !== null) return null;
  const { locomotion, aero } = r;
  if (locomotion.tag === 'zone') {
    const beat = zoneMotion(r, time)!;
    const { remainingTicks } = locomotion;
    const age = ZONE_TICKS - remainingTicks;
    const hold = 1 - 0.48 * smoothstep(age, 32, 69);
    const lift = Math.min(1, 0.64 * beat.drive + beat.release);
    return {
      kind: 'zone',
      compression: beat.compression,
      extension: lift * hold * smoothstep(remainingTicks, 0, 19),
      release: lift,
      remainingTicks,
    };
  }
  if (locomotion.tag === 'last_spurt') {
    const release = 0.32 + 0.68 * locomotion.intensity;
    return { kind: 'spurt', compression: 0, extension: 0, release };
  }
  if (aero.tag === 'slingshot_burst') {
    const { remainingTicks } = aero;
    const release =
      smoothstep(SLINGSHOT_TICKS - remainingTicks, 0, 9) * smoothstep(remainingTicks, 0, 18);
    return { kind: 'slingshot', compression: 0, extension: release, release, remainingTicks };
  }
  if (r.cornerExitStep === null || locomotion.tag === 'bonk') return null;
  const step = r.stridePhase / Math.PI - r.cornerExitStep;
  const release = smoothstep(step, 0.05, 0.39) * (1 - smoothstep(step, 1.21, 1.93));
  if (!release) return null;
  return { kind: 'exit', compression: 0, extension: release * 0.72, release };
}
