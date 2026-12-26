import { asMeters, asMps, type Meters } from '@shared/branded';
import { SIM_DT } from '../constants';
import type { RunnerState } from '../state';

const ACCEL = 41.4;
const SPEED = 7.63;
const brakingSpeed = (space: number) => Math.sign(space) * Math.sqrt(2 * ACCEL * Math.abs(space));
const limit = (value: number, max: number) => Math.max(-max, Math.min(max, value));

// Reserve shoulder room while level. Allow the lines to merge behind
// the trailing sole, which can extend farther back than the runner's hip.
const overlap = (gap: number) => {
  const t = Math.max(0, Math.min(1, (gap - 0.716) / (2.186 - 0.716)));
  return 1 - t * t * (3 - 2 * t);
};

const yieldSpeed = (
  r: RunnerState,
  player: RunnerState,
  current: number,
  desired: number,
  half: number,
) => {
  const ahead = r.s - player.s;
  const across = current - player.d;
  const closing = r.speed - player.speed;
  const wake = player.aero;
  // Choose the passing side only while there is still room to cross in front.
  const pass = wake.tag === 'slingshot_burst' && wake.targetId === r.id && ahead > 1.56;
  const side = pass ? -wake.side : Math.sign(across) || 1;
  const width = 0.956 + 0.54 * Math.abs(r.leanAngle - player.leanAngle);
  const lateral = side * player.lateralVel;
  // Leave the outside rail to a crossing runner while there is still room to stay inside.
  const exit = half - (player.d * side + lateral * 1.1) - width;
  if (
    !pass &&
    exit < 0 &&
    Math.abs(ahead) > 1.42 &&
    Math.abs(ahead) < 2.186 &&
    Math.abs(across) < lateral * 0.43
  )
    return side * Math.min(-1.86, side * desired);
  const opening = pass && ahead < 4.35 && across * side < width;
  let speed = opening ? Math.max(5.28, lateral + 6.8) : side * desired;
  let yielding = opening;
  // Project lateral braking over the next swing. Use only the previous tick
  // so runner iteration order, camera cuts and replay seeks have no effect.
  for (let i = 0; i < 10; i++) {
    const t = i * 0.026;
    const gap = Math.abs(ahead + closing * t);
    if (gap > 2.186) continue;
    const free = across * side - width * overlap(gap);
    const required = lateral - brakingSpeed(free) - ACCEL * t;
    if (required > speed) {
      speed = required;
      yielding = true;
    }
  }
  return yielding ? side * speed : undefined;
};

export const passingLine = (
  r: RunnerState,
  field: readonly RunnerState[],
  request: Meters,
  width: Meters,
): RunnerState['avoidance'] => {
  if (r.isPlayer) return;
  const current = r.avoidance?.d ?? r.d;
  const speed = r.avoidance?.velocity ?? r.lateralVel;
  const error = request - current - r.lateralVel * SIM_DT;
  const recover =
    Math.sign(error) * Math.min(8.6 * Math.abs(error), 0.72 * brakingSpeed(Math.abs(error)));
  const desired = r.lateralVel + recover;
  const player = field.find((other) => other.isPlayer);
  const target =
    player && r.lap === player.lap && r.branchId === player.branchId && player.finishTick === null
      ? yieldSpeed(r, player, current, desired, width * 0.5 - 0.53)
      : undefined;
  if (target === undefined && Math.abs(current - r.d) < 1e-5) return;
  const velocity = speed + limit(limit(target ?? desired, SPEED) - speed, ACCEL * SIM_DT);
  const lane = current + velocity * SIM_DT;
  if (Math.abs(lane - request) < 0.002 && Math.abs(velocity - r.lateralVel) < 0.46) return;
  const d = asMeters(limit(lane, Math.max(1.5, width * 0.5 - 0.53)));
  return { d, velocity: asMps((d - current) / SIM_DT) };
};
