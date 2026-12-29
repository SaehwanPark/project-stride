import { MathUtils } from 'three';
import { launchSeconds, type AthleteFrame } from '../athlete-cue';
import { neighbours, racePace } from '../rival/pace';

const { smoothstep } = MathUtils;

// Follow the runner Kai is gaining on. Right alongside, shorten the swing
// nearest their shoulder. A third runner on the other side reduces the turn.
function company(frame: AthleteFrame) {
  let challenge = 0;
  let left = 0;
  let right = 0;
  neighbours(frame, (ahead, side, closing) => {
    const lane = Math.abs(side);
    const close =
      (1 - smoothstep(Math.abs(ahead), 0.21, 1.42)) * (1 - smoothstep(lane, 0.64, 1.52));
    if (side > 0) left = Math.max(close, left);
    else right = Math.max(close, right);
    const catchUp = smoothstep(closing, 0.14, 2.1) * smoothstep(ahead, -0.92, 0.6);
    const reach = (1 - smoothstep(ahead, 2.9, 7.1)) * (1 - smoothstep(lane, 1.5, 3.5));
    challenge = Math.max(challenge, catchUp * reach);
  });
  return { challenge, side: left - right };
}

export function intent(frame: AthleteFrame) {
  const pace = racePace(frame);
  const { time, runner, lean } = frame;
  const { start, grid, running, velocity, flight } = pace;
  const { challenge, side } = company(frame);
  const age = runner.afterLineSec ?? 0;
  const coast = smoothstep(age, 0.03, 1.08);
  const reserves = runner.stamina / Math.max(1, runner.staminaMax);
  const weary = 1 - smoothstep(reserves, 0.025, 0.32);
  const worn = Math.max(weary, 0.71 * runner.recovery);
  const sprint = smoothstep(velocity, 6.79, 9.73);
  const late = smoothstep(runner.progress01, 0.69, 0.946);
  const strike = Math.max(0.94 * challenge, late);
  const air = running * flight;
  const road = running - air;
  const brake = road * coast * (1 - smoothstep(velocity, 4.15, 9.92));
  const shoulder = (road - brake) * 0.86 * side * smoothstep(velocity, 4.35, 7.9);
  const free = road - brake - Math.abs(shoulder);
  const spend = free * worn * (0.8 - 0.58 * sprint) * (1 - coast);
  const forward = free - spend;
  const pass = forward * sprint * strike * (1 - coast);
  const hunt = forward * sprint - pass;
  const jog = forward * (1 - smoothstep(velocity, 3.52, 6.79));
  const cruise = forward * (1 - sprint) - jog;
  const effort = running * smoothstep(velocity, 2.3, 10.2);
  const bank = road * lean * (1 - coast);
  const ready = grid * Math.min(time / launchSeconds, 1);
  const breath = runner.breathCount * 2 * Math.PI;
  const push = start * smoothstep(pace.departure, 0, 0.32);
  return {
    ...pace,
    ready,
    push,
    coast,
    air,
    shoulder,
    challenge,
    worn,
    spend,
    brake,
    jog,
    cruise,
    pass,
    hunt,
    effort,
    bank,
    breath,
    sprint,
  };
}

export type Intent = ReturnType<typeof intent>;
