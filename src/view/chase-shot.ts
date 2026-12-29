import * as THREE from 'three';
import type { RunnerSnapshot } from '@shared/index';

import type { RaceMetric } from '@sim/course-scale';

interface Follow {
  metric: RaceMetric;
  focus: RunnerSnapshot;
  field: readonly RunnerSnapshot[];
  speed: number;
  delta: number;
  time: number;
  width: number;
  aspect: number;
  turn: number;
  yaw: number;
  reduced: boolean;
  reset: boolean;
  charge: number;
  fov: number;
}

const { smoothstep, lerp, clamp } = THREE.MathUtils;
// An overlap can start without a slipstream. Keep the full horizontal field
// while a shoulder is alongside, including on the outside of a bend.
function clearLane(focus: RunnerSnapshot, field: readonly RunnerSnapshot[]) {
  let room = 1;
  for (const peer of field) {
    if (peer.id === focus.id || peer.finishTick !== null || peer.branchId !== focus.branchId)
      continue;
    const side = Math.abs(peer.d - focus.d);
    const gap = peer.s - focus.s;
    const near = smoothstep(gap, -3.5, -1) * (1 - smoothstep(gap, 1.9, 4.9));
    room = Math.min(room, 1 - near * (1 - smoothstep(side, 3.8, 6.4)));
  }
  return room;
}

// Include a stride behind each airborne hip when calculating the horizontal lead.
const coverStep = (
  back: number,
  side: number,
  forward: number,
  offset: number,
  gap: number,
  lane: number,
  aspect: number,
  fov: number,
) => {
  const distance = back + forward;
  const half = Math.atan(Math.tan((fov * Math.PI) / 360) * aspect) - 0.086;
  const edge = lane + Math.sign(lane) * 0.49;
  const foot = Math.atan2(edge - side, Math.max(0.34, back + gap - 1.1));
  const current = Math.atan2(offset - side, distance);
  const required = clamp(current, foot - half, foot + half);
  return clamp(side + distance * Math.tan(clamp(required, -1.02, 1.02)), -2.71, 2.71);
};
export const createFraming = () => {
  let last = -1,
    held: RunnerSnapshot['id'] | undefined,
    delay = 0,
    action = 0;
  return ({
    metric,
    focus: r,
    field,
    speed,
    delta,
    time,
    width,
    aspect,
    turn,
    yaw,
    reduced,
    reset,
    charge,
    fov,
  }: Follow) => {
    if (reset || last > time || time - last > 0.23) {
      held = undefined;
      action = 0;
    }
    last = time;
    // Keep the last rival through a lost draft, then damp out. A replay jump
    // must not inherit a target from the previous shot.
    const aero = r.aero;
    if (aero.tag === 'clean_air') delay += delta;
    else {
      delay = 0;
      held = aero.targetId;
      action = aero.tag === 'slingshot_burst' ? aero.side : 0;
    }
    const other =
      delay < 2.7
        ? field.find((o) => o.id === held && o.branchId === r.branchId && o.finishTick === null)
        : undefined;
    const gap = other ? other.s - r.s : 10;
    const lane = other ? other.d - r.d : 0;
    const ahead = other ? gap + 0.11 * clamp(other.speed - r.speed, -5, 5) : gap;
    const stride = other ? lane + 0.11 * clamp(other.lateralVel - r.lateralVel, -6, 6) : lane;
    const live =
      (1 - smoothstep(delay, 2.07, 2.67)) *
      (1 - smoothstep(Math.abs(yaw), 0, 0.48)) *
      (1 - smoothstep(Math.abs(gap), 4.45, 6.8)) *
      (1 - smoothstep(Math.abs(lane), 5.12, 7.21));
    // Rise out of a single file. When level, travel on the passing side
    // to let the other runner leave at the edge without crossing the lens.
    const stack =
      live * smoothstep(gap, 0.35, 1.28) * (1 - smoothstep(Math.abs(stride), 1.4, 3.11));
    const cut = action * live * smoothstep(-gap, -2.22, 0.17);
    const cross = Math.abs(cut);
    const sideBySide = smoothstep(Math.abs(stride), 1.56, 3.27);
    const free = smoothstep(-gap, 0.31, 1.54) * (1 - sideBySide);
    const normal = reduced ? 0.5 : 1;
    const beat = reduced ? 0 : charge;
    // As the next pair of feet comes into line with the head, move the
    // eye across the lane. Keep the road ahead near the steering axis.
    const queue =
      r.id === 'player' && !reduced
        ? stack * smoothstep(gap, 1.06, 1.83) * (1 - smoothstep(Math.abs(stride), 0.36, 0.96))
        : 0;
    const theta = normal * (0.532 * cut - 0.18 * stack) - 0.093 * queue;
    const rail = Math.max(0.2, width * 0.5 - 0.97);
    const measured = metric.kind === 'metre';
    const running = smoothstep(speed, 4, measured ? 8.6 : 16);
    const open =
      r.id === 'player' && !reduced
        ? clearLane(r, field) *
          running *
          (1 - live) *
          (1 - beat) *
          (1 - smoothstep(Math.abs(yaw), 0, 0.48))
        : 0;
    // In clear air see both elbow drives past the hood. A deep diagonal
    // separates the knee centres but hides a whole forearm on each cycle.
    // Leave the steering swing in charge as soon as the pack closes.
    const sight = measured ? open * (1 - smoothstep(Math.abs(turn), 0.095, 0.24)) : 0;
    const pace = 4.22 - 0.81 * smoothstep(speed, 0.8, measured ? 8.6 : 16) - 0.16 * open;
    const pull = beat * 0.575 + cross * 0.188;
    const height =
      1.6 +
      Math.abs(turn) * 0.56 +
      stack * 1.3 -
      0.53 * cross -
      0.112 * open +
      0.34 * queue -
      0.18 * sight;
    const tall = 1 - smoothstep(aspect, 0.5, 1.22);
    const wide = 1 - smoothstep(aspect, 0.56, 1.41);
    const regular = pace - pull + wide * live * (Math.abs(lane) * 0.84 + 0.73);
    const regularYaw = yaw + theta + turn * (1 - cross + 0.23 * open) + 0.089 * sight;
    const at = 1.076 + 0.15 * stack - 0.35 * cross - 0.09 * sight;
    const lead = (1.73 - 1.24 * stack) * Math.max(0, Math.cos(yaw));
    const f = reduced
      ? fov
      : lerp(fov, 65.79 + 5.48 * cross * (1 - beat) - 2.33 * beat, live) - 4.8 * open;
    const lock = (1 - smoothstep(-gap, 1.13, 2.1)) * live;
    const pad = clamp(0.35 * lane, -1.76, 1.76) * lock * (1 - free);
    // Leave look-ahead on the open side of the runner for the next group.
    const offset = pad + cut * free * 0.76 - 1.53 * Math.sin(theta) - 0.22 * queue - 0.09 * sight;
    const fit = sideBySide * live * (1 - smoothstep(-gap, 1.19, 1.79));

    // A portrait display can carry only one lane until the runners are level.
    // Ease out for the crossing, leaving the player's steering axis in view.
    const approach = live * smoothstep(-gap, -1.71, 0.04) * (1 - smoothstep(-gap, 1.3, 2.5));
    const span = Math.abs(stride);
    const margin = clamp(
      1.6 * span + 1.6 + 0.81 * smoothstep(-gap, -0.3, 1.14) + 0.42 * sideBySide,
      3.86,
      9.46,
    );
    const length = lerp(3.49, margin, approach);
    const range = lerp(regular, length, tall);
    const away = smoothstep(-gap, 0.99, 2.26);
    const motion = turn + 0.235 * theta + theta * away * 0.7;
    const path = lerp(regularYaw, yaw + motion, tall);
    const angle = clamp(
      path,
      Math.asin(clamp((-rail - r.d) / range, -1, 1)),
      Math.asin(clamp((rail - r.d) / range, -1, 1)),
    );
    const back = range * Math.cos(angle),
      side = range * Math.sin(angle);
    const eye = height + 0.29 * wide * live;
    const goal = lerp(offset, coverStep(back, side, lead, offset, ahead, stride, aspect, f), fit);
    // Reserve space in front of the outward wrist with the same preview
    // horizon used for the sole, then release the other lane.
    const space = (0.37 + 0.197 * approach) * clamp(stride, -4.46, 4.46) * (1 - away);
    const steer = clamp(space / Math.max(2.62, back + 0.57 * ahead), -0.207, 0.207);
    const middle = side + Math.tan(clamp(-angle + steer, -1.03, 1.03)) * (back + lead);
    const lateral = lerp(goal, middle, tall * live);

    return { back, side, eye, lead, lateral, at, fov: f };
  };
};
