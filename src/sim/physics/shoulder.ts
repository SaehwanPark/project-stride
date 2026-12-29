import { clampRatio01 } from '@shared/index';
import { SIM_DT } from '../constants';
import type { RaceMetric } from '../course-scale';
import type { RunnerState } from '../state';

function rise(x: number, a: number, b: number) {
  const t = clampRatio01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

const limit = (x: number) => Math.min(1, Math.max(-1, x));
const follow = (previous: number, goal: number, seconds: number) =>
  goal + (previous - goal) * Math.exp(-SIM_DT / seconds);

const shoulderRange = 3.24;

export function passProximity(a: RunnerState, b: RunnerState) {
  if (a.branchId !== b.branchId || a.lap !== b.lap) return 'split';
  const { x, y, z } = a.worldPos;
  const gap = Math.hypot(b.worldPos.x - x, b.worldPos.y - y, b.worldPos.z - z);
  return gap < shoulderRange ? 'near' : 'wide';
}

// Pose history only. An exchange is between two bodies travelling on the
// same road. It must not depend on who won the previous scoring tick.
export function shoulderLoad(
  runner: RunnerState,
  field: readonly RunnerState[],
  metric: RaceMetric,
  planted: boolean,
) {
  const before = runner.strideLoad;
  const old = before?.contest ?? 0;
  let side = 0,
    look = 0,
    chase = 0;
  if (runner.speed >= 6)
    for (const peer of field) {
      if (
        peer.id === runner.id ||
        peer.branchId !== runner.branchId ||
        peer.lap !== runner.lap ||
        peer.finishTick !== null
      )
        continue;
      const ahead =
        metric.kind === 'tour'
          ? (peer.s - runner.s) * metric.scale
          : (peer.worldPos.x - runner.worldPos.x) * runner.forward.x +
            (peer.worldPos.y - runner.worldPos.y) * runner.forward.y +
            (peer.worldPos.z - runner.worldPos.z) * runner.forward.z;
      const across = (peer.avoidance?.d ?? peer.d) - (runner.avoidance?.d ?? runner.d);
      const width = Math.abs(across);
      const close = clampRatio01((0.46 - Math.abs(ahead)) / 0.31);
      const near = clampRatio01((shoulderRange - width) / 1.31) * clampRatio01((width - 0.29) / 0.54);
      const lane = Math.sign(across) * near;
      side += lane * close;
      if (metric.kind === 'tour' || !lane) continue;

      // Glance on approach, then find the lane again before drawing level.
      // A late reply belongs to the next foot, not another turn of the head.
      const closing = runner.speed - peer.speed;
      const until = ahead / Math.max(0.8, Math.abs(closing));
      const inView = rise(until, -0.08, 0.15) * (1 - rise(until, 0.44, 0.94));
      look += lane * inView * rise(closing, 0.06, 0.86) * (1 - rise(ahead, 0.6, 1.24));
      const counter = rise(-closing, 0.1, 0.48) * rise(old * lane, 0.33, 0.85);
      chase += lane * counter * rise(ahead, -0.12, 0.01) * (1 - rise(ahead, 0.055, 0.16));
    }
  const pressure = limit(side);
  const release = Math.abs(pressure) < Math.abs(old);
  const contest = follow(old, pressure, release ? (planted ? 0.074 : 0.21) : 0.083);
  if (metric.kind === 'tour') return { contest };
  const eyes = before?.look ?? 0;
  return {
    contest,
    look: follow(eyes, limit(look), 0.043),
    chin: follow(before?.chin ?? 0, eyes, 0.081),
    chase: follow(before?.chase ?? 0, limit(chase), chase ? 0.072 : planted ? 0.115 : 0.21),
  };
}
