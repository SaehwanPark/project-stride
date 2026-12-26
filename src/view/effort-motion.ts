import { SIM_HZ } from '@sim/constants';
import { ZONE_PUSH_TICK, ZONE_TICKS, type RunnerSnapshot } from '@shared/index';
import type { ComputedGaitPose } from './gait-solver';

const smoothstep = (v: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// Complete the rebound within the half-cycle that owns the ZONE impulse.
// The next step can arrive in just seven ticks, even in continuous playback.
export const zoneMotion = (runner: RunnerSnapshot | undefined, time: number) => {
  if (runner?.locomotion.tag !== 'zone') return null;
  const step = runner.lastContact;
  const age = ZONE_TICKS - runner.locomotion.remainingTicks;
  const passed = step && age >= ZONE_PUSH_TICK && time * SIM_HZ - step.tick <= age - ZONE_PUSH_TICK;
  const phase =
    step?.pushOff === 'zone'
      ? Math.max(0, runner.stridePhase / Math.PI - step.cycle * 2 - (step.foot === 'left' ? 0 : 1))
      : passed
        ? 1
        : -1;
  const compression = smoothstep(age, 0, 11) * (1 - smoothstep(phase, 0.03, 0.52));
  const drive = phase > 0 ? Math.sin(Math.PI * Math.min(1, phase)) ** 2 : 0;
  const release = smoothstep(phase, 0.19, 0.98);
  return { compression, drive, release, shout: phase >= 0 && age < 32 };
};

export const applyEffort = (
  pose: ComputedGaitPose,
  beat: ReturnType<typeof zoneMotion>,
  sprint: boolean,
  phase: number,
) => {
  if (beat) {
    const { compression, drive } = beat;
    pose.hipHeight -= 0.079 * compression;
    pose.bodyForwardPitch += compression * 0.132;
    pose.headPitch -= compression * 0.145;
    pose.chestTwistY *= 0.64;
    pose.armLPitch *= 0.89 + drive * 0.33;
    pose.armRPitch *= 0.89 + drive * 0.33;
    pose.armLRoll *= 0.72;
    pose.armRRoll *= 0.72;
  } else if (sprint) {
    const twist = Math.sin(2 * Math.PI * phase + 0.12);
    pose.bodyRoll += 0.085 * twist;
    pose.headRoll -= 0.064 * twist;
    pose.chestTwistY *= 1.36;
    pose.shoulderHeave += 0.023 * Math.abs(twist);
    pose.armLPitch *= 1.23;
    pose.armRPitch *= 1.23;
    pose.armLRoll += 0.13;
    pose.armRRoll -= 0.13;
    pose.foreArmLPitch += Math.max(0, twist) * 0.29;
    pose.foreArmRPitch += Math.max(0, -twist) * 0.29;
  }
};
