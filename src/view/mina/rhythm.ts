import { MathUtils } from 'three';
import { BONK_TICKS } from '@shared/index';
import { sampleTrackAt } from '@sim/track-math';
import type { AthleteFrame } from '../athlete-cue';

const { smoothstep: s } = MathUtils;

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
  const { runner: r, track, speed, lean } = frame;
  const v = speed * track.metric.scale;
  const after = r.afterLineSec ?? 0;
  const finish = r.finishTick !== null;
  const easeOff = finish ? s(after, 0.09, 0.59) : 0;
  const rest = finish ? 1 - s(v, 0.32, 1.69) : 0;
  const spent =
    r.locomotion.tag === 'bonk'
      ? s(BONK_TICKS - r.locomotion.recoveryTicks, 0, 10)
      : s(r.recovery, 0.47, 0.94);
  // On the metre course a long arc can require very little steering input.
  // Blend the keyed turn from the road and steering, leaving heading to the race.
  const arc =
    !finish && track.metric.kind === 'metre'
      ? Math.atan((sampleTrackAt(track, r.branchId, r.s).curvature * v * v) / 9.81)
      : 0;
  const turn = lean + 0.64 * arc * (1 - s(Math.abs(lean), 0.06, 0.3));
  const bank = s(Math.abs(turn), 0.013, 0.3) * s(v, 2.5, 6);
  return { look: glance(frame), rest, easeOff, spent, turn, bank };
}

export type Rhythm = ReturnType<typeof rhythm>;
