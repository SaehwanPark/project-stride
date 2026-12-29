import { MathUtils } from 'three';
import type { AthleteFrame } from '../athlete-cue';

const { smoothstep, clamp, lerp } = MathUtils;

function beat(t: number, start: number, crest: number, hold: number, end: number) {
  return smoothstep(t, start, crest) * (1 - smoothstep(t, hold, end));
}

// Read the same approach on a seek as in a continuous shot. Signed time to
// level shoulders makes the eyes lead even when two runners close slowly.
export function attention({ runner, field, track, showcase, cue, reduced }: AthleteFrame) {
  const still = {
    eyes: 0,
    chin: 0,
    reply: 0,
    relief: 0,
    stand: 0,
    contest: 0,
    ...(track.metric.kind === 'metre' ? { chase: 0 } : {}),
  };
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
    reply = 0,
    contest = 0,
    relief = 0;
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
    const glance =
      gaining * beat(until, -0.12, 0.09, 0.44, 0.78) +
      losing * 0.74 * beat(until, -0.25, -0.05, 0.09, 0.29);
    const turn =
      gaining * beat(until, -0.24, -0.01, 0.23, 0.54) +
      losing * 0.45 * beat(until, -0.16, 0.08, 0.22, 0.43);
    const effort = gaining * beat(until, -0.38, -0.11, 0.085, 0.34);

    // As shoulders separate sideways the longitudinal speed can reverse.
    // Let the eyes release before the chin, without a second look at the
    // same person when their speed crosses ours. This also works on a seek.
    const opening = Math.sign(across) * (peer.lateralVel - runner.lateralVel);
    const parting = smoothstep(opening, 0.32, 1.89) * (1 - smoothstep(Math.abs(gap), 0.24, 0.55));
    // She can still be driving off the loaded leg when the other runner
    // moves outward or starts to pull away. Keep this response separate
    // from a look, and independent of the instant rank on the timing line.
    const close = 1 - smoothstep(Math.abs(gap), 0.19, 0.92);
    const drawing = smoothstep(speed, 0.04, 1.14);
    const level = 1 - smoothstep(Math.abs(gap), 0.056, 0.41);
    const pressure = Math.max(drawing, 0.75 * level, 0.94 * parting);
    contest += side * close * pressure;
    const away = Math.max(0, Math.abs(across) - 1.35) / clamp(opening, 1.6, 3.6);
    eyes += lerp(glance, side * (1 - smoothstep(away, 0.015, 0.234)), parting);
    chin += lerp(turn, side * (1 - smoothstep(away, 0.095, 0.4)), parting);
    reply += lerp(effort, side * beat(away, -0.045, 0.114, 0.283, 0.53), parting);
    // A shoulder just ahead of another is still under pressure. Let the
    // familiar half-smile return only as she actually pulls clear.
    relief = Math.max(relief, Math.abs(effort) * smoothstep(-gap, 0.07, 0.24) * (1 - parting));
  }
  const history = runner.strideLoad;
  const exchange = track.metric.kind === 'metre' && history?.look !== undefined;
  const chase = exchange ? (history.chase ?? 0) : 0;
  if (exchange) {
    // On a counter-pass the eyes have already returned to the road.
    // Keep the effort in the face, and let the next strike answer it.
    eyes = history.look ?? 0;
    chin = history.chin ?? 0;
    reply = lerp(reply, 0.72 * chase, Math.abs(chase));
    relief *= 1 - Math.abs(chase);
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
  return {
    eyes: limit(eyes),
    chin: limit(chin),
    reply: limit(reply),
    relief,
    stand,
    ...(exchange ? { chase } : {}),
    contest: lerp(limit(contest), runner.strideLoad?.contest ?? limit(contest), 0.66),
  };
}
