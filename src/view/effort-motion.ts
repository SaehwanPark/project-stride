import { SIM_HZ } from '@sim/constants';
import { ZONE_PUSH_TICK, ZONE_TICKS, type RunnerSnapshot } from '@shared/index';
import type { ComputedGaitPose } from './gait-solver';

const unit = (n: number) => Math.min(1, Math.max(0, n));

/** Work from the actual plant, including when playback starts mid-action. */
export const zoneMotion = (runner: RunnerSnapshot | undefined, time: number) => {
  if (runner?.locomotion.tag !== 'zone') return null;
  const age = ZONE_TICKS - runner.locomotion.remainingTicks;
  const step = runner.lastContact;
  const since =
    step?.pushOff === 'zone'
      ? Math.max(0, time * SIM_HZ - step.tick)
      : age >= ZONE_PUSH_TICK && step && time * SIM_HZ - step.tick <= age - ZONE_PUSH_TICK
        ? 12
        : -1;
  const compression = unit((age - 2) / 10) * (1 - unit(since / 6));
  const drive = since >= 0 ? Math.sin(Math.PI * unit(since / 12)) : 0;
  const release = unit(since / 9);
  return { compression, drive, release, shout: since >= 0 && age < 34 };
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
