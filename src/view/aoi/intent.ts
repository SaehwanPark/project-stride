import { MathUtils } from 'three';
import { BONK_TICKS } from '@shared/index';
import type { AthleteFrame } from '../athlete-cue';

const { smoothstep: s, clamp } = MathUtils;
const calm = { side: 0, eyes: 0, brace: 0, breath: 0, answer: 0 };

// An overtaking player reaches the eyes, shoulder and trailing elbow in that order.
// Sample relative position so a cut, rewind or dropped display frame cannot repeat a timer.
function meeting({ runner: r, field, track, cue, time }: AthleteFrame) {
  if (cue !== 'run' || r.finishTick !== null || r.locomotion.tag === 'bonk') return calm;
  const player = field.find((x) => x.isPlayer);
  if (
    !player ||
    player.finishTick !== null ||
    player.lap !== r.lap ||
    player.branchId !== r.branchId
  )
    return calm;
  const advance = (player.s - r.s) * track.metric.scale;
  const across = player.d - r.d;
  const closing = (player.speed - r.speed) * track.metric.scale;
  if (Math.abs(advance) > 3.6 || Math.abs(across) > 3.2 || closing < 0.16) return calm;
  const push = s(time, 0.65, 1.7) * s(closing, 0.16, 0.99) * (1 - s(Math.abs(across), 1.3, 3.2));
  const t = advance / clamp(closing, 1.6, 5.4);
  const pulse = (a: number, b: number, c: number, d: number) =>
    push * s(t, a, b) * (1 - s(t, c, d));
  return {
    side: -Math.tanh(across * 2.8),
    eyes: pulse(-0.48, -0.23, -0.028, 0.13),
    brace: pulse(-0.34, -0.13, 0.06, 0.245),
    breath: pulse(-0.21, -0.055, 0.044, 0.19),
    answer: pulse(-0.04, 0.17, 0.44, 0.71),
  };
}

export function intent(frame: AthleteFrame) {
  const { runner: r, speed, track, mode, cue } = frame;
  const pass = meeting(frame);
  const after = r.afterLineSec ?? 0;
  const end = r.finishTick !== null;
  const v = speed * track.metric.scale;
  const braking = end ? s(after, 0.1, 0.66) : 0;
  const settle = end ? 1 - s(v, 0.22, 1.95) : Number(cue === 'idle');
  const tired =
    r.locomotion.tag === 'bonk'
      ? s(BONK_TICKS - r.locomotion.recoveryTicks, 0, 11)
      : s(r.recovery, 0.56, 0.99);
  const surge =
    r.locomotion.tag === 'last_spurt'
      ? r.locomotion.intensity
      : mode === 'zone'
        ? 1
        : r.aero.tag === 'slingshot_burst'
          ? 0.73
          : 0;
  const nearLine =
    1 - s((1 - r.progress01) * track.totalLength * track.laps * track.metric.scale, 1, 9);
  const kick = Math.max(pass.answer, surge, nearLine * (1 - braking)) * (1 - tired);
  const shade = r.aero.tag === 'drafting' ? s(r.aero.charge, 0, 0.72) : 0;
  const air = s(v, 1, 10) * (1 - shade * 0.54) * (1 - 0.32 * tired);
  return { pass, tired, kick, braking, settle, after, air, shade };
}
export type Intent = ReturnType<typeof intent>;
