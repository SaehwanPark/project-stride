import { MathUtils } from 'three';
import type { Body } from './athlete-body';
import type { AthleteFrame, AthleteModel } from './athlete-cue';
import { finishGesture, recovery } from './athlete-recovery';
import { driveToLine } from './finish-drive';

const { smoothstep, lerp } = MathUtils;
const leadIn = 6.3;

export const createFinishMotion =
  (body: Body, model: AthleteModel) =>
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
      const effort = track.metric.kind === 'metre'
        ? smoothstep(r.speed, 5.4, 9.1)
        : smoothstep(r.speed, 11, 20);
      const drive = effort * (1 - 0.58 * smoothstep(remaining, 21, 61));
      return driveToLine(body, phase, r.breathCount, drive);
    }
    const winner = r.rank === 1;
    const p = phase * 2 * Math.PI;
    const breath = r.breathCount * 2 * Math.PI;
    const inhale = Math.sin(breath);

    body.start();
    const reach = (1 - smoothstep(remaining, 0, leadIn)) * (1 - smoothstep(after, 0, 0.43));
    const { settle, arc, turn, tip } = recovery[model];
    const { rise, open } = finishGesture(model, after);
    const lift = smoothstep(after, 0.09 * settle, 0.5 * settle);
    const easy = smoothstep(after, 0.31 * settle, settle);
    const breathe = smoothstep(after, 0.044 * settle, 0.21 * settle);
    const curl = rise * (1 - open);
    const recoil = rise * (1 - easy);
    const shout = winner ? curl : 0;
    const joy = winner ? lift : 0;
    const loss = winner ? 0 : lift;
    const lengthen = smoothstep(after, 0.42 * settle, settle);
    body.move(-0.023 * shout, -0.026 * reach + 0.009 * lengthen, 0.089 * reach - 0.024 * easy);
    body.pelvis(5 * reach - 8 * easy, -2 * reach, reach);
    body.spine(8 * reach - 14 * lift + 6 * loss, 4 * reach - 8 * shout, -3 * shout);
    body.chest(
      11 * reach - 21 * lift - 6 * easy + 17 * loss,
      3 * reach - 8 * shout + 3 * recoil * Math.sin(p),
      -6 * shout + 3 * loss * inhale,
    );
    body.neck(10 * reach - 14 * joy + 6 * loss, -7 * shout, -4 * shout - 5 * loss);
    body.head(
      7 * reach - 16 * joy + (10 + tip) * loss + 2 * lift * inhale,
      turn * lift * (1 - 0.51 * easy),
      -8 * joy - 9 * loss,
    );
    const arm = (d: number, j: typeof body.left) => {
      // Left arm clears the outside eye from the reaction camera.
      const high = d > 0 ? shout : 0;
      const stride = d * Math.cos(p + 1.51);
      const drop = loss * (1 + 0.17 * inhale);
      const k = Math.min(1, reach * 0.57 + 0.53 * lift + 0.41 * easy + high * 0.71);
      // Keep one running beat under the fist. Let the forearm follow
      // the shoulder down instead of snapping both to the resting angle.
      const trail = smoothstep(after, 0.45 * settle, settle);
      const width = lerp(31, arc, easy);
      const carry = d * Math.cos(p + 1.51 - 0.41 * lift);
      j.shoulder(
        11 * reach - 13 * joy + 4 * drop,
        -3 * joy + 4 * recoil * stride,
        d * (2 * high - 7 * drop - 3 * easy),
      );
      const a = lerp(18 - 13 * easy + width * stride + reach * 51, -91, high);
      const f = lerp(
        -53 + lerp(26, arc * 0.81, trail) * carry + reach * 71 + 16 * drop + 20 * trail,
        -157,
        high,
      );
      j.upper(a, d * (31 * high - 2), d * (11 + 5 * high + 6 * reach - 4 * easy), k);
      j.lower(f, d * (22 * high + 1), d * (4 - 13 * high + 15 * reach - 3 * trail), k);
      j.hand(f - 7 + 7 * trail, d * (21 * high), d * (5 - 16 * high - 4 * trail), k);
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
      look: 0.0026 * turn * recoil,
      lift: 0.046 * reach + 0.022 * joy - (0.024 + 0.002 * tip) * loss,
    };
  };
export type FinishMotion = ReturnType<ReturnType<typeof createFinishMotion>>;
