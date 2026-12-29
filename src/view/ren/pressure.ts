import { MathUtils } from 'three';
import { BONK_TICKS } from '@shared/index';
import type { AthleteFrame } from '../athlete-cue';
import { neighbours, racePace } from '../rival/pace';

const { smoothstep: s } = MathUtils;

function pass(frame: AthleteFrame) {
  // Start the break before drawing level. Keep looking down the lane and
  // recover the near shoulder once the other runner slips behind.
  let challenge = 0;
  let shoulder = 0;
  neighbours(frame, (ahead, left, gain) => {
    const space = Math.abs(left);
    const forward = s(ahead, -0.94, 0.28) * (1 - s(ahead, 1.49, 4.55));
    const reach = (1 - s(space, 1.08, 2.74)) * s(gain, 0.11, 1.27);
    challenge = Math.max(challenge, reach * forward);
    const overlap = (1 - s(Math.abs(ahead), 0.2, 0.89)) * (1 - s(space, 0.57, 1.19));
    shoulder += Math.tanh(left * 3.3) * overlap;
  });
  const established = s(frame.time, 0.88, 2.48);
  return { challenge: established * challenge, shoulder: established * Math.tanh(shoulder) };
}

export function pressure(frame: AthleteFrame) {
  const { runner: r, time, track } = frame;
  const pace = racePace(frame);
  const { velocity, grid, running } = pace;
  const { challenge, shoulder } = pass(frame);
  const measure = grid * s(time, 0.25, 1.04) * (1 - s(time, 1.51, 2.09));
  const gathering = grid * s(time, 2.13, 3.75);
  const age = r.afterLineSec ?? 0;
  const brake = s(age, 0.062, 0.52);
  const coast = brake * (1 - s(velocity, 3.35, 5.21));
  const worn =
    r.locomotion.tag === 'bonk'
      ? s(BONK_TICKS - r.locomotion.recoveryTicks, 0, 12)
      : s(r.recovery, 0.29, 0.96);
  const covered = r.aero.tag === 'drafting' ? s(r.aero.charge, 0, 0.54) : 0;
  const pressure =
    r.locomotion.tag === 'last_spurt'
      ? r.locomotion.intensity
      : r.locomotion.tag === 'zone' || r.aero.tag === 'slingshot_burst'
        ? 1
        : 0;
  const toLine = (1 - r.progress01) * track.totalLength * track.laps * track.metric.scale;
  const finish = (1 - s(toLine, 2.31, 16.88)) * (1 - s(age, 0, 0.32));
  const push = Math.max(challenge, pressure, finish) * s(velocity, 5.8, 8.39);
  const bend = s(Math.abs(frame.lean), 0.075, 0.39) * (1 - pace.gait.jog);
  const air = running * s(velocity, 1.45, 9.2) * (1 - 0.42 * covered);
  return {
    ...pace,
    measure,
    gathering,
    age,
    brake,
    coast,
    worn,
    covered,
    push,
    bend,
    air,
    challenge,
    shoulder,
  };
}

export type Pressure = ReturnType<typeof pressure>;
