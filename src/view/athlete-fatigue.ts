import { MathUtils } from 'three';
import { BONK_TICKS } from '@shared/index';
import type { Body } from './athlete-body';
import type { AthleteFrame } from './athlete-cue';

const { smoothstep, clamp } = MathUtils;
const fresh = { drag: 0, air: 0, haze: 0 };
export type Fatigue = Readonly<typeof fresh>;
export const createFatigue =
  (b: Body) =>
  ({ runner: r, mode, cue, phase }: AthleteFrame): Fatigue => {
    if (cue !== 'run' || r.finishTick !== null) return fresh;
    const due =
      r.locomotion.tag === 'bonk'
        ? BONK_TICKS - r.locomotion.recoveryTicks
        : mode === 'bonk'
          ? BONK_TICKS
          : -1;
    const t = phase * 2 * Math.PI;
    const breath = r.breathCount * Math.PI * 2;
    const recover = r.recovery;
    const drag = due >= 0 ? smoothstep(due, 0, 13) : smoothstep(recover, 0.68, 1);
    if (!drag) return fresh;
    const weight = drag * (0.77 + 0.23 * Math.cos(breath + 0.17));
    const offset = drag * (0.63 * Math.cos(t - 0.46) + 0.64 * Math.cos(0.5 * breath));
    const pulse = Math.sin(breath - 0.15) * drag;
    b.start();
    b.move(-0.023 * offset, -0.044 * drag - 0.012 * pulse, 0.018 * weight);
    b.pelvis(3 * drag, -6 * offset, 5 * offset);
    b.spine(6 * weight, -4 * offset, 7 * offset);
    b.chest(11 * drag + 3 * weight, -3 * offset, 9 * offset + 3 * drag);
    b.neck(14 * drag + 2 * pulse, -5 * offset, 10 * offset);
    b.head(18 * drag + 3 * pulse, -6 * offset, 6 * offset + 2 * weight);
    const slack = (x: number, j: typeof b.left) => {
      const down = x > 0 ? drag * 0.61 : drag;
      const hang = down * (0.72 + 0.28 * Math.cos(breath + x * 0.74));
      const cycle = x * Math.cos(t + 1.66);
      j.shoulder(down * 11 + 3 * weight, -offset * 4, 6 * offset - 10 * x * down);
      j.upper(down * (-29 * cycle + 5), -4 * offset, 8 * offset + x * 7 * down);
      j.lower((33 - 12 * cycle) * hang, -4 * offset + x * (10 * down), 7 * offset + x * 13 * hang);
      j.hand(27 * down, 0, 4 * offset + x * 15 * down);
      j.thigh(-5 * cycle * drag);
      j.calf(-4 * weight);
      j.foot();
    };
    slack(1, b.left);
    slack(-1, b.right);
    return {
      drag,
      air: clamp(0.63 + 0.24 * Math.sin(breath + 0.17) + 0.16 * Math.sin(2.37 * breath), 0.22, 1),
      haze: weight,
    };
  };
