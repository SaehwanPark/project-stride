import { MathUtils } from 'three';
import { launchSeconds, type AthleteFrame } from '../athlete-cue';
import { neighbours, racePace } from '../rival/pace';

const { clamp, smoothstep } = MathUtils;

function guard(frame: AthleteFrame) {
  let left = 0,
    right = 0;
  neighbours(frame, (ahead, side, closing) => {
    const near = 1 - smoothstep(Math.abs(side), 0.56, 1.36);
    // Protect the raised elbow a little before drawing level.
    const gap = Math.abs(ahead - 0.11 * clamp(closing, -1.5, 1.5));
    const overlap = near * (1 - smoothstep(gap, 0.23, 1.04));
    if (side > 0) left = Math.max(left, overlap);
    if (side < 0) right = Math.max(right, overlap);
  });
  return left - right;
}

export function ascent(frame: AthleteFrame) {
  const { runner, time } = frame;
  const clock = racePace(frame);
  const { velocity, running, flight, grid } = clock;
  const ready = grid * clamp(time / launchSeconds, 0, 1);
  const rise = smoothstep(runner.slope, 0.009, 0.068);
  const after = runner.afterLineSec ?? 0;
  const release = smoothstep(after, 0.07, 1.42);
  const brake = Math.max(
    runner.strideLoad?.brakePosture ?? runner.strideLoad?.brake ?? 0,
    smoothstep(after, 0.035, 0.72) * (1 - smoothstep(after, 2.2, 3.8)),
  );
  const fatigue = Math.max(
    runner.strideLoad?.fatigue ?? 0,
    1 - smoothstep(runner.stamina / Math.max(1, runner.staminaMax), 0.035, 0.245),
  );
  const phase = clock.cycle(0.16);
  const push = smoothstep(velocity, 3.1, 7.8);
  const air = running * flight;
  const planted = running - air;
  const check = planted * brake;
  const shoulder = (planted - check) * guard(frame) * push;
  const room = planted - check - Math.abs(shoulder);
  const tired = room * fatigue * 0.79 * (1 - release);
  const climb = (room - tired) * push * rise;
  const level = room - tired - climb;
  const race = level * smoothstep(velocity, 6.84, 10.15);
  const easy = level * (1 - smoothstep(velocity, 3.38, 6.78));
  const exhale = 0.5 + 0.5 * Math.cos(2 * Math.PI * runner.breathCount);
  return {
    running,
    phase,
    ready,
    start: clock.start,
    departure: clock.departure,
    grid,
    idle: clock.idle,
    air,
    check,
    shoulder,
    tired,
    climb,
    race,
    easy,
    middle: level - race - easy,
    exhale,
    release,
    velocity,
    rise,
    after,
    fatigue,
    push,
  };
}

export type Climb = ReturnType<typeof ascent>;
