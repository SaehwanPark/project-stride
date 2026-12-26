import { MathUtils } from 'three';
import type { AthleteFrame } from './athlete-cue';
import type { Body } from './athlete-body';

// The first and second push use the same anchor after a camera cut or seek.
const exit = (r: AthleteFrame['runner']) => {
  if (r.cornerExitStep === null || r.finishTick !== null) return 0;
  const offset = r.stridePhase / Math.PI - r.cornerExitStep;
  return smoothstep(offset, 0, 0.235) * (1 - smoothstep(offset, 1.26, 1.85));
};
const { clamp, smoothstep } = MathUtils;
export const createCorner = (body: Body) => {
  return (frame: AthleteFrame) => {
    if (frame.cue !== 'run') return;
    const { runner: r, phase, lean } = frame;
    const slide = clamp(r.lateralVel / 6.45, -1, 1);
    const turn = clamp(lean / 0.41, -1, 1);
    const force = Math.abs(turn);
    const wave = Math.cos((phase - 0.043) * Math.PI * 2);
    const load = Math.max(0, turn * wave);
    const push = exit(r);
    const spring = wave * wave * push;
    if (!turn && !push && !slide) return;
    body.start();
    body.move(
      0.023 * slide - turn * (0.036 + 0.018 * load),
      -0.022 * force - 0.032 * load - 0.029 * spring,
      0.021 * force + 0.047 * push,
    );
    body.pelvis(force, turn * 5.4, turn * 2);
    body.spine(2 * force + spring, -turn * 5, turn * 14);
    body.chest(3.4 * force + 3.5 * spring, -turn * 12, turn * 23);
    body.neck(force, -turn * 13, turn * 16);
    body.head(-1.7 * force, -16 * clamp(lean / 0.23, -1, 1) * (1 - 0.86 * push), turn * 7);
    const draw = (x: number, j: typeof body.left) => {
      const outer = Math.max(0, x * turn);
      const inner = Math.max(0, -x * turn);
      j.shoulder(force * 2, -turn * 12, turn * 22 + x * outer * 8);
      j.upper(
        outer * 4 - inner * 1.5 + wave * x * (6 * push + outer * 4),
        -turn * 10,
        turn * 21 + x * (outer * 6 + inner * 9),
      );
      j.lower(
        outer * 9 + 3 * force,
        -turn * 11 + x * (13 * outer + 5 * force),
        turn * 19 + x * 7 * force,
      );
      j.hand(outer * 10 + 2 * force, -turn * 10 + x * outer * 10, turn * 15 + x * 4 * force);
      const q = (phase + (x > 0 ? 0 : 0.5)) % 1;
      const ride =
        Math.max(0, slide * x) * x * smoothstep(q, 0.3, 0.51) * (1 - smoothstep(q, 0.62, 0.83));
      j.thigh(-spring * wave * x * 3.4, ride * 7, ride * 7.5);
      j.calf(0, -ride * 6, ride * 3);
      j.foot(0, -ride * 4);
    };
    draw(1, body.left);
    draw(-1, body.right);
  };
};
