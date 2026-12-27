import { MathUtils } from 'three';
import type { Body } from './athlete-body';
import type { AthleteFrame } from './athlete-cue';
import { driveToLine } from './finish-drive';

const { smoothstep, lerp } = MathUtils;
const leadIn = 6.3;

export const createFinishMotion =
  (body: Body) =>
  ({ runner: r, phase, track, cue, mode, finishDrive }: AthleteFrame) => {
    if (cue !== 'run') return;
    const after = r.afterLineSec ?? 0;
    const remaining =
      r.afterLineSec !== undefined || r.finishTick !== null
        ? 0
        : (1 - r.progress01) * track.totalLength * track.laps;
    if (remaining > leadIn) {
      // Preserve actual spurt, fatigue and ZONE acting, even in a solo close-up.
      if (!finishDrive || mode !== 'cruising' || r.recovery > 0.68) return;
      const drive = smoothstep(r.speed, 11, 20) * (1 - 0.58 * smoothstep(remaining, 21, 61));
      return driveToLine(body, phase, r.breathCount, drive);
    }
    const winner = r.rank === 1;
    const p = phase * 2 * Math.PI;
    const breath = r.breathCount * 2 * Math.PI;
    const inhale = Math.sin(breath);

    body.start();
    const reach = (1 - smoothstep(remaining, 0, leadIn)) * (1 - smoothstep(after, 0, 0.43));
    const lift = smoothstep(after, 0.22, 1.28);
    const easy = smoothstep(after, 0.71, 2.91);
    const breathe = smoothstep(after, 0.11, 0.51);
    const curl = smoothstep(after, 0.33, 1.06) * (1 - smoothstep(after, 1.46, 2.21));
    const shout = winner ? curl : 0;
    const joy = winner ? lift : 0;
    const loss = winner ? 0 : lift;
    const lengthen = smoothstep(after, 1.1, 2.7);
    body.move(-0.023 * shout, -0.026 * reach + 0.009 * lengthen, 0.089 * reach - 0.024 * easy);
    body.pelvis(5 * reach - 8 * easy, -2 * reach, reach);
    body.spine(8 * reach - 14 * lift + 6 * loss, 4 * reach - 8 * shout, -3 * shout);
    body.chest(
      11 * reach - 21 * lift - 6 * easy + 17 * loss,
      3 * reach - 8 * shout,
      -6 * shout + 3 * loss * inhale,
    );
    body.neck(10 * reach - 14 * joy + 6 * loss, -7 * shout, -4 * shout - 5 * loss);
    body.head(
      7 * reach - 16 * joy + 16 * loss + 2 * lift * inhale,
      -11 * joy + 8 * loss,
      -8 * joy - 9 * loss,
    );
    const arm = (d: number, j: typeof body.left) => {
      // Left arm clears the outside eye from the reaction camera.
      const high = d > 0 ? shout : 0;
      const turn = d * Math.cos(p + 1.51);
      const drop = loss * (1 + 0.17 * inhale);
      const arc = 0.52 * lift + 0.36 * easy;
      const k = Math.min(1, reach * 0.57 + arc + high * 0.71);
      j.shoulder(11 * reach - 13 * joy + 4 * drop, -3 * joy, d * (2 * high - 7 * drop));
      const a = lerp(18 + 31 * turn + reach * 51, -90, high);
      const f = lerp(-53 + 26 * turn + reach * 71 + 22 * drop, -157, high);
      j.upper(a, d * (31 * high - 2), d * (11 + 5 * high + 6 * reach), k);
      j.lower(f, d * (22 * high + 1), d * (4 - 13 * high + 15 * reach), k);
      j.hand(f - 7, d * (21 * high), d * (5 - 16 * high), k);
      j.thigh();
      j.calf();
      j.foot();
    };
    arm(1, body.left);
    arm(-1, body.right);
    return {
      reach,
      joy: joy * (0.96 - 0.23 * easy),
      loss,
      relief: breathe,
      air: lerp(0.78, 0.29 + 0.11 * inhale, easy) + 0.15 * curl,
      look: -0.029 * shout,
      lift: 0.046 * reach + 0.022 * joy - 0.042 * loss,
    };
  };
export type FinishMotion = ReturnType<ReturnType<typeof createFinishMotion>>;
