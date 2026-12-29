import { MathUtils } from 'three';
import { launchSeconds, type AthleteFrame } from '../athlete-cue';
import { neighbours, racePace } from '../rival/pace';

const { smoothstep } = MathUtils;

// Sora breaks early. A runner drawing up from behind can catch her eye
// before they reach her shoulder. Only fold the arm inside the nearer lane.
function guard(frame: AthleteFrame) {
  let left = 0,
    right = 0,
    glance = 0;
  neighbours(frame, (ahead, lateral, closing) => {
    const span = Math.abs(lateral);
    const room = smoothstep(span, 0.04, 0.35) * (1 - smoothstep(span, 0.65, 1.48));
    const close = room * (1 - smoothstep(Math.abs(ahead), 0.31, 1.25));
    if (lateral > 0) left = Math.max(left, close);
    else right = Math.max(right, close);
    const approaching = smoothstep(-closing, 0.21, 1.7) * smoothstep(ahead, -3.1, -0.61);
    const behind = approaching * (1 - smoothstep(ahead, -0.24, 0.66));
    glance += Math.sign(lateral) * Math.max(room * behind, close);
  });
  return { inside: left - right, glance: MathUtils.clamp(glance, -1, 1) };
}

export function tempo(frame: AthleteFrame) {
  const clock = racePace(frame);
  const { grid, running, velocity, flight } = clock;
  const { runner } = frame;
  const ready = grid * Math.min(1, frame.time / launchSeconds);
  const { inside, glance } = guard(frame);
  const age = runner.afterLineSec ?? 0;
  const coast = smoothstep(age, 0.04, 1.16);
  const effort = smoothstep(velocity, 2.1, 9.81);
  const air = running * flight;
  const road = running - air;
  const brake = road * coast * (1 - smoothstep(velocity, 3.58, 8.98));
  const shoulder = (road - brake) * inside * effort * 0.91;
  const clear = road - brake - Math.abs(shoulder);
  const reserves = runner.stamina / Math.max(1, runner.staminaMax);
  const worn = Math.max(1 - smoothstep(reserves, 0.054, 0.27), 0.8 * runner.recovery);
  const spent = clear * worn * (0.87 - 0.45 * effort) * (1 - coast);
  const moving = clear - spent;
  const tap = moving * (1 - smoothstep(velocity, 2.7, 5.64));
  const full = moving * smoothstep(velocity, 5.64, 8.82);
  const settle = Math.max(0, moving - full - tap);
  const burst = 1 - smoothstep(runner.s * frame.track.metric.scale, 31, 88);
  const reply = 0.73 * Math.abs(glance) * smoothstep(runner.progress01, 0.17, 0.43);
  const kick = smoothstep(runner.progress01, 0.877, 0.971);
  const dash = full * Math.max(burst, reply, kick) * (1 - coast) * (1 - worn * 0.54);
  const bank = road * frame.lean * (1 - coast);
  return {
    ...clock,
    ready,
    coast,
    effort,
    air,
    brake,
    shoulder,
    worn,
    spent,
    tap,
    settle,
    pitch: full - dash,
    dash,
    bank,
    glance: glance * road,
  };
}

export type Tempo = ReturnType<typeof tempo>;
