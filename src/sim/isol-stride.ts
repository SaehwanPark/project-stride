import type { StrideLoad } from '@shared/snapshot';
import type { StyleTag } from '@shared/types';
import type { Vec3 } from '@shared/index';
import { GAIT_STRIDE_TABLE } from './constants';

// One left-to-left cycle of the 01.83.1 source, before any race scaling.
// The shoe receives pressure on the ball, rolling to the tip near release.
export const steps = {
  Piston: { metres: 2.1, hz: 1.7, support: 0.284, lead: 0.277, width: 0.082 },
  Drive: { metres: 2.92, hz: 2.02, support: 0.234, lead: 0.315, width: 0.073 },
  Sprint: { metres: 3.48, hz: 2.32, support: 0.21, lead: 0.342, width: 0.066 },
} as const;

const first = 0.475;
export const push = {
  metres: 0.5 * 8.55 * first ** 2,
  lead: 0.366,
  stance: 0.5 * (0.397 / first) ** 2,
  back: 0.5 * (0.104 / first) ** 2,
  end: 0.5 + (1.3 - first) * steps.Piston.hz,
};

// Phase before the first right strike integrates travel from rest.
// Afterwards Start was drawn in the Piston clock, even through the wrap.
export const startTime = (cycles: number) =>
  cycles < 0.5
    ? first * Math.sqrt(Math.max(0, 2 * cycles))
    : first + (cycles - 0.5) / steps.Piston.hz;

const ease = (v: number, a: number, b: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// The race clock advances along s, but a runner changing lanes travels
// diagonally. Start with both feet on their marks, then turn into the
// measured velocity. Limit the heading at walking speed and at the rail.
export function stepHeading(speed: number, lateralVel: number, phase: number) {
  const slope =
    Math.max(-0.55, Math.min(0.55, lateralVel / Math.max(5, speed))) *
    ease(phase / (2 * Math.PI), push.stance, 0.5);
  const cos = 1 / Math.hypot(1, slope);
  return { slope, cos, sin: slope * cos };
}

type Heading = ReturnType<typeof stepHeading>;

export function treadForward(road: { forward: Vec3; right: Vec3 }, turn: Heading): Vec3 {
  const { forward: f, right: r } = road;
  const { cos, sin } = turn;
  return {
    x: f.x * cos + r.x * sin,
    y: f.y * cos + r.y * sin,
    z: f.z * cos + r.z * sin,
  };
}

// Reach is already measured along s. Rotate only the signed width.
// The pad is then fixed in course space until the end of its support.
export function footprint(reach: number, width: number, turn: Heading) {
  return { advance: reach - width * turn.sin, across: reach * turn.slope + width * turn.cos };
}

/**
 * Keep the game path in official metres. Choose cadence independently
 * of the crossfade. In the runner's frame the tread travels only the
 * distance between poses. Both lengths describe the same time interval.
 */
export function isolStride(speed: number, style: StyleTag, load?: StrideLoad) {
  const v = Math.max(speed, 0);
  const fatigue = ease(load?.fatigue ?? 0, 0.04, 0.96);
  const braking = ease(load?.brake ?? 0, 0.04, 0.96);
  // Fatigue shortens recovery and keeps more of each step on the ground.
  // Leave enough knee travel to receive the following foot during braking.
  const carry = 1 - 0.72 * fatigue;
  const jog = 1 - ease(v, 5.5, 13.5) * carry;
  const fullSprint = ease(v, 14, 22) * carry * (1 - 0.52 * braking);
  const runDrive = 1 - jog - fullSprint;
  const mix = (k: keyof typeof steps.Piston) =>
    jog * steps.Piston[k] + runDrive * steps.Drive[k] + fullSprint * steps.Sprint[k];
  const nominalCps = mix('hz');
  const march = steps.Piston;
  const crossover = march.hz * march.metres;
  const progress = (v - crossover) / (25.3 - crossover);
  const tempo = march.hz + progress * (steps.Sprint.hz - march.hz);
  const spread = 1 + 0.52 * (GAIT_STRIDE_TABLE.styleScale[style] - 1) * (1 - jog);
  const cyclesPerSec = Math.min(v / march.metres, tempo) / spread;
  const metres = mix('metres') * spread;
  const strideLen = cyclesPerSec > 0 ? v / cyclesPerSec : metres;
  const scale = metres / strideLen;
  const stance = mix('support');
  const lead = mix('lead') + 0.5 * stance * (metres - mix('metres')) + 0.023 * braking;
  return {
    fatigue,
    braking,
    jog,
    runDrive,
    fullSprint,
    nominalCps,
    cyclesPerSec,
    stance,
    strideLen,
    metres,
    scale,
    lead,
    reach: lead / scale,
    width: mix('width'),
  };
}

export type IsolStride = ReturnType<typeof isolStride>;
