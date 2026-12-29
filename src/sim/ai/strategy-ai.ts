import { asRadians, type Tick } from '@shared/branded';
import type { InputFrame, RivalStrategy } from '@shared/index';
import type { RunnerState } from '../state';
import {
  effectiveMainS,
  sampleTrackAt,
  type CompiledTrack,
} from '../track-math';

const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

const STRATEGY_PARAMS: Readonly<
  Record<
    RivalStrategy,
    {
      readonly earlyThrottle: number;
      readonly midThrottle: number;
      readonly spurtProgressMin: number;
      readonly minStaminaToSpurt: number;
      readonly shortcutChance: number;
      readonly laneBias: number;
    }
  >
> = {
  front_runner: {
    earlyThrottle: 1.0,
    midThrottle: 0.94,
    spurtProgressMin: 0.62,
    minStaminaToSpurt: 18,
    shortcutChance: 0.65,
    laneBias: -0.18,
  },
  pace_chaser: {
    earlyThrottle: 0.95,
    midThrottle: 0.96,
    spurtProgressMin: 0.66,
    minStaminaToSpurt: 16,
    shortcutChance: 0.55,
    laneBias: 0.05,
  },
  late_surger: {
    earlyThrottle: 0.9,
    midThrottle: 0.93,
    spurtProgressMin: 0.58,
    minStaminaToSpurt: 12,
    shortcutChance: 0.72,
    laneBias: 0.14,
  },
  end_closer: {
    earlyThrottle: 0.87,
    midThrottle: 0.92,
    spurtProgressMin: 0.54,
    minStaminaToSpurt: 8,
    shortcutChance: 0.78,
    laneBias: -0.1,
  },
};

export const generateAiInput = (
  runner: RunnerState,
  allRunners: readonly RunnerState[],
  track: CompiledTrack,
  tick: Tick,
): InputFrame => {
  const params = STRATEGY_PARAMS[runner.strategy];
  const measured = track.metric.kind === 'metre';
  const sample = sampleTrackAt(track, runner.branchId, runner.s);
  const totalCourseLen = (track.totalLength as number) * track.laps;
  const currMainS =
    (runner.lap - 1) * (track.totalLength as number) +
    effectiveMainS(track, runner.branchId, runner.s);
  const progress01 = clamp(currMainS / Math.max(1, totalCourseLen), 0, 1);

  // Desired lateral offset: aim apex on curves, try shortcut branch, slipstream ahead
  let targetD = params.laneBias * (sample.width as number) * 0.25;
  if (Math.abs(sample.curvature) > (measured ? 0.009 : 0.004)) {
    targetD = Math.sign(sample.curvature) * sample.width * (measured ? -0.18 : 0.3);
  }

  let forkLine: number | undefined;
  // Opportunistic shortcut approach on main track
  if (runner.branchId === 'main') {
    for (const branch of track.branchList) {
      if (!branch.isShortcut) continue;
      const distToFork = (branch.forkS as number) - (runner.s as number);
      if (distToFork > -5 && distToFork < (measured ? 22 : 45)) {
        const hash = ((runner.id.charCodeAt(runner.id.length - 1) + 7) % 10) / 10;
        if (hash < params.shortcutChance) {
          targetD = branch.side * (sample.width as number) * 0.32;
        } else if (measured) {
          targetD = -branch.side * sample.width * 0.08;
        }
        if (measured && distToFork >= 0) forkLine = targetD;
      }
    }
  }

  // Drafting / slingshot behavior
  let wantsDraft = false;
  if (runner.aero.tag === 'drafting' && runner.aero.charge >= 1) {
    // Pull out cleanly for slingshot burst
    targetD = (runner.d as number) >= 0 ? -(sample.width as number) * 0.28 : (sample.width as number) * 0.28;
  } else {
    for (const other of allRunners) {
      if (other.id === runner.id || other.branchId !== runner.branchId) continue;
      const otherS = other.s as number;
      const ds = otherS - (runner.s as number);
      if (ds > (measured ? 1.45 : 3) && ds < track.metric.draftReach && Math.abs((other.d as number) - (runner.d as number)) < 3.6) {
        if (progress01 < 0.78 || runner.strategy === 'late_surger' || runner.strategy === 'end_closer') {
          targetD = other.d as number;
          wantsDraft = true;
          break;
        }
      }
    }
  }

  // Gentle oscillating line offset keeps pack visually alive and natural
  const wave = Math.sin((tick as number) * 0.015 + runner.id.length * 1.7) * 0.55;
  targetD += wave;
  // Hold the chosen line over the last few strides. A draft target
  // cannot make the entire pack follow the same shortcut.
  if (forkLine !== undefined) {
    targetD = forkLine;
    wantsDraft = false;
  }

  const maxSteer = wantsDraft ? 0.5 : 1;
  const steer = clamp((targetD - runner.d) * 0.48, -maxSteer, maxSteer);
  const staminaRatio = (runner.stamina as number) / Math.max(1, runner.stats.staminaMax as number);

  let throttle = progress01 < 0.3 ? params.earlyThrottle : params.midThrottle;
  if (sample.slope < -0.025) throttle = 1.0;
  if (staminaRatio < 0.2 && progress01 < 0.72) {
    throttle = Math.min(throttle, 0.78);
  }

  const spurt =
    (progress01 >= params.spurtProgressMin && (runner.stamina as number) > params.minStaminaToSpurt) ||
    ((runner.zoneCharge as number) >= 0.99 && (runner.stamina as number) > 20) ||
    (progress01 > 0.85 && (runner.stamina as number) > 6);

  const leanOrDraft =
    wantsDraft ||
    (Math.abs(sample.curvature) > (measured ? 0.01 : 0.0045) && runner.speed > (measured ? 4.5 : 10));

  return {
    steer,
    throttle,
    brake: 0,
    spurt,
    leanOrDraft,
    lookYaw: asRadians(0),
  };
};

/** Pure autopilot input for QA verification of main track or forced shortcut traversal. */
export const generateAutopilotInput = (
  runner: RunnerState,
  track: CompiledTrack,
  forceShortcutId?: string,
): InputFrame => {
  const sample = sampleTrackAt(track, runner.branchId, runner.s);
  let targetD = Math.abs(sample.curvature) > 0.004
    ? Math.sign(sample.curvature) * (sample.width as number) * 0.25
    : 0;

  if (forceShortcutId && runner.branchId === 'main') {
    const branch = track.branches.get(forceShortcutId as typeof runner.branchId);
    if (branch) {
      const dist = (branch.forkS as number) - (runner.s as number);
      if (dist > -4 && dist < 50) {
        targetD = branch.side * (sample.width as number) * 0.36;
      }
    }
  }

  const steer = clamp((targetD - (runner.d as number)) * 0.65, -1, 1);
  const staminaRatio = (runner.stamina as number) / Math.max(1, runner.stats.staminaMax as number);
  const totalCourseLen = (track.totalLength as number) * track.laps;
  const progress =
    ((runner.lap - 1) * (track.totalLength as number) +
      effectiveMainS(track, runner.branchId, runner.s)) /
    Math.max(1, totalCourseLen);

  return {
    steer,
    throttle: staminaRatio < 0.15 ? 0.72 : 1.0,
    brake: 0,
    spurt:
      (progress > 0.78 && (runner.stamina as number) > 10) ||
      (runner.zoneCharge as number) >= 0.99,
    leanOrDraft: Math.abs(sample.curvature) > 0.004,
    lookYaw: 0 as InputFrame['lookYaw'],
  };
};
