import { MathUtils } from 'three';
import { BONK_TICKS } from '@shared/index';
import type { AthleteFrame } from '../athlete-cue';

const { clamp, smoothstep: s } = MathUtils;

// A pace chaser tracks the runner coming level. Across the fork the
// nearest station can be on another road, so measure in the local road frame.
function glance({ runner: r, field, time, cue, track }: AthleteFrame) {
  let weight = 0,
    side = 0,
    close = 0;
  if (cue !== 'run' || r.finishTick !== null) return { weight, side, close };
  for (const peer of field) {
    if (
      peer.id === r.id ||
      peer.finishTick !== null ||
      peer.lap !== r.lap ||
      peer.branchId !== r.branchId
    )
      continue;
    const x = peer.worldPos.x - r.worldPos.x;
    const z = peer.worldPos.z - r.worldPos.z;
    const across = -x * r.right.x - z * r.right.z;
    const ahead = x * r.forward.x + z * r.forward.z;
    const delta = Math.abs(peer.speed - r.speed) * track.metric.scale;
    const near = (1 - s(Math.abs(across), 0.79, 2.24)) * s(time, 0.82, 2.41);
    const strength =
      near * s(ahead, -1.12, -0.37) * (1 - s(ahead, 0.31, 1.37)) * s(delta, 0.12, 1.12);
    if (strength > weight) {
      weight = strength;
      side = Math.tanh(2.6 * across);
      close =
        (1 - s(Math.abs(ahead), 0.09, 0.64)) * (1 - s(Math.abs(across), 0.53, 1.26)) * strength;
    }
  }
  return { weight, side, close };
}

export function rhythm(frame: AthleteFrame) {
  const { runner: r, track, cue, time, phase } = frame;
  const look = glance(frame);
  const v = frame.speed * track.metric.scale;
  const after = r.afterLineSec ?? 0;
  const finish = r.finishTick !== null;
  const easeOff = finish ? s(after, 0.09, 0.59) : 0;
  const gather = easeOff * (1 - s(v, 2.6, 5.35));
  const rest = cue === 'idle' ? 1 : finish ? 1 - s(v, 0.32, 1.69) : 0;
  const given = cue === 'launch' ? s(phase, 0.62, 0.84) : Number(cue !== 'grid');
  const running = given * (1 - rest);
  const checking = cue === 'grid' ? s(time, 0.29, 0.94) * (1 - s(time, 1.54, 2.17)) : 0;
  const spent =
    r.locomotion.tag === 'bonk'
      ? s(BONK_TICKS - r.locomotion.recoveryTicks, 0, 10)
      : s(r.recovery, 0.47, 0.94);
  const covered = r.aero.tag === 'drafting' ? s(r.aero.charge, 0, 0.66) : 0;
  const pursuit =
    r.locomotion.tag === 'last_spurt'
      ? r.locomotion.intensity
      : r.aero.tag === 'slingshot_burst' || r.locomotion.tag === 'zone'
        ? 1
        : 0;
  const remaining = (1 - r.progress01) * track.totalLength * track.laps * track.metric.scale;
  const drive = Math.max(pursuit, 1 - s(remaining, 2, 11)) * s(v, 4.9, 8.34);
  const lean = clamp(frame.lean, -0.58, 0.58);
  const bank = s(Math.abs(lean), 0.07, 0.41);
  const air = s(v, 1.28, 9.5) * (1 - 0.47 * covered);
  const lift = Math.max(0, r.worldPos.y - r.groundHeight);
  const flight = r.locomotion.tag === 'airborne' ? s(lift, 0.006, 0.185) : 0;
  const crest = r.locomotion.tag === 'airborne' ? s(-r.locomotion.verticalVel, -2.3, 2.3) : 0;
  return {
    look,
    after,
    easeOff,
    gather,
    rest,
    given,
    running,
    checking,
    spent,
    covered,
    drive,
    lean,
    bank,
    air,
    flight,
    crest,
  };
}

export type Rhythm = ReturnType<typeof rhythm>;
