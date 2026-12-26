import * as THREE from 'three';
import type { Body } from './athlete-body';
import type { PassTiming } from './athlete-rhythm';
import type { AthleteFrame } from './athlete-cue';

type Beat = (start: number, top: number, hold: number, stop: number) => number;

const react = (body: Body, side: number, phase: number, beat: Beat, timing: PassTiming) => {
  const { glance, twist, pitch, tilt, shrug, drive, leadIn, release } = timing;
  const lead = side * beat(-0.48 - leadIn, -0.245 - leadIn, 0.015, 0.23);
  const sight = beat(-0.31 - leadIn, -0.095, 0.015, release);
  const load = beat(-0.29 - leadIn, -0.14, -0.02, 0.22);
  const kick = beat(-0.042, 0.116, 0.301, 0.575) * drive;
  if (sight + load + kick + Math.abs(lead) < 0.0001) return;
  const turn = sight * side;
  body.start();
  body.spine(1.8 * load + 2 * kick, -twist * 0.59 * side * load);
  body.chest(3.6 * load + 7 * kick, -twist * side * load, side * shrug * load);
  body.neck((pitch * 0.63 - 2) * sight, -0.57 * glance * turn, tilt * 0.63 * turn);
  body.head((pitch - 2) * sight + 1.35 * kick, -glance * turn, tilt * turn);
  const swing = Math.cos(phase * Math.PI * 2 - 0.23) * kick;
  const stroke = (d: number, arm: Body['left']) => {
    const sweep = d * swing;
    const out = Math.max(d * side, 0) * load;
    arm.shoulder(5 * kick, -0.69 * twist * side * load, side * shrug * load - 8 * d * out);
    arm.upper(sweep * 8.2 - 5 * out, -3 * side * load, d * (3.6 * load + 1.8 * kick));
    arm.lower(sweep * 12, -4 * side * load, d * 3.8 * load);
    arm.hand(sweep * 8.46, -3 * side * load);
  };
  stroke(1, body.left);
  stroke(-1, body.right);
  return {
    eyes: 0.081 * lead,
    raise: 0.012 * sight,
    lips: Math.min(0.99, 0.15 + kick * 1.01),
    force: Math.min(1, Math.max(sight, kick)),
    resist: load,
  };
};

// Relative distance and closing speed put both runners on the same beat even after a replay seek.
// Lead with the eyes, load the outside shoulder and drive the next backswing.
export const createAnswer =
  (body: Body, timing?: PassTiming) =>
  ({ runner: r, field, cue, phase }: AthleteFrame) => {
    if (r.isPlayer || cue !== 'run' || r.finishTick !== null || r.locomotion.tag === 'bonk') return;
    const foe = field.find((p) => p.isPlayer);
    if (!foe || foe.finishTick !== null || foe.branchId !== r.branchId || foe.lap !== r.lap) return;
    const s = THREE.MathUtils.smoothstep;
    const forward = foe.s - r.s,
      across = foe.d - r.d,
      speed = foe.speed - r.speed;
    if (Math.abs(forward) > 3.7 || Math.abs(across) > 5.31 || speed < 0.39) return;
    const time = forward / THREE.MathUtils.clamp(speed, 2.65, 5.96);
    const pressure = s(speed, 0.39, 2.22) * (1 - s(Math.abs(across), 3.51, 5.31));
    const beat = (start: number, top: number, hold: number, stop: number) =>
      pressure * s(time, start, top) * (1 - s(time, hold, stop));
    const side = Math.tanh(across * 1.12);
    if (timing) return react(body, side, phase, beat, timing);
    const look = side * beat(-0.54, -0.14, 0.03, 0.29);
    const turn = beat(-0.37, -0.075, 0.11, 0.32);
    const brace = beat(-0.45, -0.16, 0.09, 0.24);
    const action = beat(-0.055, 0.21, 0.31, 0.61);
    if (Math.abs(look) + turn + brace + action < 0.0005) return;
    const check = side * turn;
    body.start();
    body.spine(2.08 * brace + 3 * action, -4 * side * brace);
    body.chest(3 * brace + 6 * action, -9 * side * brace, 5 * side * brace);
    body.neck(-1.27 * turn, -15 * check, 3 * check);
    body.head(-2.98 * turn + 1.26 * action, -27 * check, 5.63 * check);
    const rhythm = Math.cos(2 * Math.PI * phase - 0.15);
    const arc = (d: number, a: Body['left']) => {
      const away = Math.max(d * side, 0) * brace;
      const sweep = d * rhythm;
      a.shoulder(4 * action, -6.6 * side * brace, 4 * side * brace - 9 * d * away);
      a.upper(sweep * 8 * action - 6 * away, -4 * side * brace, d * (2 * action + 3.9 * brace));
      a.lower(sweep * 11 * action, -4 * side * brace, d * 3 * brace);
      a.hand(sweep * 8 * action, -4 * side * brace);
    };
    arc(1, body.left);
    arc(-1, body.right);
    return {
      eyes: 0.076 * look,
      raise: 0.015 * turn,
      lips: 0.07 + 0.92 * action,
      force: Math.max(turn, action),
      resist: brace,
    };
  };

export type Answer = ReturnType<ReturnType<typeof createAnswer>>;
