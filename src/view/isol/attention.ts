import { MathUtils } from 'three';
import type { AthleteFrame } from '../athlete-cue';

const { smoothstep, clamp } = MathUtils;

function beat(t: number, start: number, crest: number, hold: number, end: number) {
  return smoothstep(t, start, crest) * (1 - smoothstep(t, hold, end));
}

// Read the same approach on a seek as in a continuous shot. Signed time to
// level shoulders makes the eyes lead even when two runners close slowly.
export function attention({ runner, field, track, showcase, cue, reduced }: AthleteFrame) {
  const still = { eyes: 0, chin: 0, reply: 0, stand: 0 };
  if (
    showcase ||
    reduced ||
    cue !== 'run' ||
    runner.finishTick !== null ||
    runner.aero.tag === 'slingshot_burst'
  )
    return still;
  let eyes = 0,
    chin = 0,
    reply = 0;
  for (const peer of field) {
    if (
      peer.id === runner.id ||
      peer.branchId !== runner.branchId ||
      peer.lap !== runner.lap ||
      peer.finishTick !== null
    )
      continue;
    const gap = peer.s - runner.s;
    const across = peer.d - runner.d;
    if (Math.abs(gap) > 3 || Math.abs(across) > 3.24) continue;
    const speed = runner.speed - peer.speed;
    const side = Math.sign(across) * beat(Math.abs(across), 0.29, 0.83, 1.93, 3.24);
    const until = gap / clamp(Math.abs(speed), 0.79, 3.6);
    const gaining = side * smoothstep(speed, 0.06, 1.02);
    const losing = side * smoothstep(-speed, 0.11, 1.32);
    // A runner coming from behind enters peripheral vision later. Only
    // catching someone prompts the short smile and stronger arm drive.
    eyes += gaining * beat(until, -0.12, 0.09, 0.44, 0.78);
    eyes += losing * 0.74 * beat(until, -0.25, -0.05, 0.09, 0.29);
    chin += gaining * beat(until, -0.24, -0.01, 0.23, 0.54);
    chin += losing * 0.45 * beat(until, -0.16, 0.08, 0.22, 0.43);
    reply += gaining * beat(until, -0.38, -0.11, 0.085, 0.34);
  }
  const limit = (n: number) => clamp(n, -1, 1);
  // The crowd swells over the last 100 m. A glance at the first bank of
  // seats is secondary to racing the person beside her.
  const left = (1 - runner.progress01) * track.totalLength * track.laps;
  const seats =
    left < 100 &&
    track.props.find((p) => p.kind === 'grandstand' && p.branchId === runner.branchId && p.t > 0.9);
  const stand = seats
    ? Math.sign(seats.lateralOffset) *
      beat(left - (1 - seats.t) * track.totalLength, -2, 6, 11, 22) *
      smoothstep(100 - left, 0, 9) *
      (1 - Math.min(1, Math.abs(eyes) + Math.abs(chin) + Math.abs(reply)))
    : 0;
  return { eyes: limit(eyes), chin: limit(chin), reply: limit(reply), stand };
}
