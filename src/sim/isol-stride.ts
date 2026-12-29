import type { StrideLoad } from '@shared/snapshot';
import type { StyleTag } from '@shared/types';
import type { Vec3 } from '@shared/index';
import { computeBlendedStrideMeta, GAIT_STRIDE_TABLE } from './constants';
import { tour, type RaceMetric } from './course-scale';

// Source cycles are measured on the same fixed road as the race. The
// distance that can pass under a loaded leg is limited by the rig, even
// though the centre of mass travels several metres during recovery.
export const steps = {
  Piston: { metres: 2.1, hz: 1.7, support: 0.284, lead: 0.277, width: 0.082 },
  Drive: { metres: 3.25, hz: 2.1, support: 0.21, lead: 0.319, width: 0.073 },
  Sprint: { metres: 5, hz: 2.54, support: 0.15, lead: 0.365, width: 0.066 },
  Straight: { metres: 10.5 / 2.28, hz: 2.28, support: 0.085 * 2.28, lead: 0.439, width: 0.062 },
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
export function stepHeading(
  speed: number,
  lateralVel: number,
  phase: number,
  metric: RaceMetric = tour,
) {
  const forward =
    metric.kind === 'metre'
      ? Math.sqrt(Math.max(0.01, speed * speed - lateralVel * lateralVel))
      : metric.scale * Math.max(5, speed);
  const slope =
    Math.max(-0.55, Math.min(0.55, lateralVel / forward)) *
    ease(phase / (2 * Math.PI), push.stance, 0.5);
  const cos = 1 / Math.hypot(1, slope);
  return { slope, cos, sin: slope * cos, metric };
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

// The lead is measured in the shoe's direction. Subtract the distance
// covered since strike along s, including its lateral component, exactly once.
export function footprint(lead: number, width: number, turn: Heading, travelled = 0) {
  // The tour integrates station distance. The metre race integrates the
  // diagonal path, so project its residual travel onto both road axes.
  const along = turn.metric.kind === 'metre' ? travelled * turn.cos : travelled;
  return {
    advance: (lead * turn.cos - width * turn.sin) / turn.metric.scale - along,
    across: lead * turn.sin + width * turn.cos - along * turn.metric.scale * turn.slope,
  };
}

/** Cadence sets race metres per cycle. Contact ends when the body has
 * passed the reachable pressure arc. The rest of the cycle is free flight.
 * A lane change covers that arc sooner by the cosine of its heading. */
export function isolStride(
  speed: number,
  style: StyleTag,
  load?: StrideLoad,
  metric: RaceMetric = tour,
) {
  const measured = metric.kind === 'metre';
  const sprint = measured ? steps.Straight : steps.Sprint;
  const v = Math.max(speed, 0);
  const fatigue = ease(load?.fatigue ?? 0, 0.04, 0.96);
  const braking = ease(load?.brake ?? 0, 0.04, 0.96);
  // Fatigue shortens the recovery and the distance the leg can support.
  // Leave enough knee travel to receive the following foot during braking.
  const carry = 1 - 0.72 * fatigue;
  const jog = 1 - (measured ? ease(v, 3.57, 6.82) : ease(v, 5.5, 13.5)) * carry;
  const fullSprint =
    (measured ? ease(v, 6.82, 9.65) : ease(v, 14, 22)) * carry * (1 - 0.52 * braking);
  const runDrive = 1 - jog - fullSprint;
  const mix = (k: keyof typeof steps.Piston) =>
    jog * steps.Piston[k] + runDrive * steps.Drive[k] + fullSprint * sprint[k];
  const nominalCps = mix('hz');
  const march = steps.Piston;
  const crossover = (march.hz * march.metres) / metric.scale;
  const progress = (v - crossover) / (25.3 - crossover);
  // Join the measured authoring keys continuously. Pitch and stride change
  // recovery length, never the physical reach of a loaded leg.
  const tempo = measured
    ? v <= 6.825
      ? march.hz + (0.4 * (v - crossover)) / (6.825 - crossover)
      : steps.Drive.hz + (0.18 * (v - 6.825)) / (10.5 - 6.825)
    : march.hz + progress * (sprint.hz - march.hz);
  const spread =
    1 + (measured ? 0.31 : 0.52) * (GAIT_STRIDE_TABLE.styleScale[style] - 1) * (1 - jog);
  const cyclesPerSec = Math.min((v * metric.scale) / march.metres, tempo) / spread;
  const metres = mix('metres') / metric.scale;
  const strideLen = cyclesPerSec > 0 ? v / cyclesPerSec : metres;
  const arc = (step: (typeof steps)[keyof typeof steps]) => step.metres * step.support;
  const travel = jog * arc(steps.Piston) + runDrive * arc(steps.Drive) + fullSprint * arc(sprint);
  const bodyStride = strideLen * metric.scale;
  const stance = travel / bodyStride;
  const lead = mix('lead') + 0.023 * braking;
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
    travel,
    bodyStride,
    lead,
    width: mix('width'),
  };
}

export type IsolStride = ReturnType<typeof isolStride>;

// Keep the old rigs and their own pose keys. Only their travel clock and
// choice of effort on the new course share the player's measured envelope.
export const fieldStride = (speed: number, style: StyleTag, metric: RaceMetric) =>
  metric.kind === 'metre'
    ? isolStride(speed, style, undefined, metric)
    : computeBlendedStrideMeta(speed, style);
