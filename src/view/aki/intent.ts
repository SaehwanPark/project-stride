import { MathUtils } from 'three';
import { launchSeconds, type AthleteFrame } from '../athlete-cue';
import { neighbours, racePace } from '../rival/pace';

const { clamp, smoothstep } = MathUtils;
export const pulse = (time: number, center: number, width: number) =>
  1 - smoothstep(Math.abs(time - center), 0, width);

// The nearer shoulder sets the sign. Competitors on both sides can cancel
// a glance without switching gaze between two equally close runners.
function beside(frame: AthleteFrame) {
  let left = 0,
    right = 0;
  neighbours(frame, (ahead, across, closing) => {
    const line =
      smoothstep(Math.abs(across), 0.08, 0.45) * (1 - smoothstep(Math.abs(across), 1.16, 2.65));
    const distance = Math.abs(ahead - clamp(closing, -3, 3) * 0.13);
    const weight = line * (1 - smoothstep(distance, 0.47, 2.23));
    if (across > 0) left = Math.max(left, weight);
    else right = Math.max(right, weight);
  });
  return left - right;
}

function firstPush({ runner: r }: AthleteFrame) {
  if (r.cornerExitStep === null || r.finishTick !== null || r.afterLineSec !== undefined) return 0;
  const step = r.stridePhase / Math.PI - r.cornerExitStep;
  return (
    smoothstep(step, -0.47, 0.1) *
    (1 - smoothstep(step, 1.21, 3.21)) *
    smoothstep(r.cornerExitBoostTicks, 0, 7)
  );
}

export function intent(frame: AthleteFrame) {
  const { runner: r, mode, time } = frame;
  const { velocity, cycle, start, grid, idle, departure, running, flight } = racePace(frame);
  const phase = cycle(0.16);
  const ready = grid * clamp(time / launchSeconds, 0, 1);
  const exit = firstPush(frame);
  const besideMe = beside(frame);
  const race = r.afterLineSec === undefined;
  const coastTime = Math.max(0, r.afterLineSec ?? 0);
  const gather = running * smoothstep(coastTime, 0.052, 0.524);
  const loose = 1 - smoothstep(velocity, 3.75, 6.45);
  const fatigue = 1 - smoothstep(r.stamina / Math.max(1, r.staminaMax), 0.062, 0.267);
  const tired = mode === 'bonk' ? 1 : fatigue * 0.557;
  const tucked = r.aero.tag === 'drafting' ? r.aero.charge : 0;
  const push = race
    ? Math.max(
        exit,
        mode === 'zone' ? 0.942 : mode === 'last_spurt' ? 0.724 : 0,
        r.aero.tag === 'slingshot_burst' ? 0.836 : 0,
      )
    : 0;
  const quick = smoothstep(velocity, 4.29, 7.25);
  const challenge =
    Math.abs(besideMe) * quick * (0.49 + 0.42 * Math.max(push, pulse(phase % 0.5, 0.325, 0.245)));
  const look = Math.sign(besideMe) * challenge;
  const loaded = Math.max(push * quick, challenge);
  return {
    velocity,
    phase,
    start,
    grid,
    idle,
    departure,
    running,
    flight,
    ready,
    exit,
    gather,
    loose,
    tired,
    tucked,
    push,
    challenge,
    look,
    loaded,
  };
}

export type Intent = ReturnType<typeof intent>;
