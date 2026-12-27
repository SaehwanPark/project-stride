import { MathUtils, type Vector3 } from 'three';
import type { RunnerSnapshot } from '@shared/index';

const { smoothstep, clamp, lerp, degToRad, radToDeg } = MathUtils;

interface Pack {
  focus: RunnerSnapshot;
  rival: RunnerSnapshot;
  right: Vector3;
  forward: Vector3;
  field?: readonly RunnerSnapshot[];
  reduced: boolean;
}

interface Framing {
  x: number;
  y: number;
  z: number;
  eye: number;
  side: number;
  back: number;
  fov: number;
}

type Aim = (
  angle: number,
  weight: number,
  lead: number,
  lift: number,
  range: number,
  degrees: number,
  sideTarget?: number,
) => Framing;

// A pair stays in profile. As more athletes come within passing distance,
// look down the lanes with a longer lens, easing back toward the winner.
export const framePack = (
  { focus, rival, right, forward, field, reduced }: Pack,
  pan: number,
  age: number,
  aim: Aim,
  offset: Vector3,
): Framing => {
  let lateral = 0,
    weight = 1,
    advance = 0,
    nearby = 0;
  for (const runner of field ?? []) {
    if (runner.id === focus.id || runner.branchId !== focus.branchId) continue;
    const run = runner.s - focus.s;
    const w = 1 - smoothstep(Math.abs(run), 4.82, 10.96);
    if (runner.id !== rival.id) nearby += 1 - smoothstep(Math.abs(run), 8.24, 18.24);
    weight += w;
    lateral += w * (runner.d - focus.d);
    advance += w * smoothstep(run, -1.44, 3.6);
  }
  const crowd = smoothstep(nearby, 0.938, 2.684);
  const approach = clamp(advance / 3, 0, 1);
  const open = reduced ? 0.66 : smoothstep(age, 0.218, 1.52);
  const theta = lerp(1.267 + 0.16 * pan, 0.072 - 0.204 * open, crowd);
  const sideTarget = (lateral / weight) * (1 - 0.654 * open) * crowd;
  const range = lerp(4.1, 12.37, crowd);
  const minView = lerp(
    4.1 * Math.tan(degToRad(38.5 * 0.5)),
    1.381 + 0.87 * approach + 0.102 * (1 - open),
    crowd,
  );
  const shot = aim(
    theta,
    0,
    0.194,
    0.312 + crowd * (0.271 + 1.091 * (1 - open)),
    range,
    2 * radToDeg(Math.atan(minView / range)),
    sideTarget,
  );
  if (!crowd) return shot;

  // Project each nearby runner's head and sole onto the focal plane. The
  // bank is already in the world height. Leave room beneath for controls.
  const y = shot.y + right.y * shot.x + forward.y * shot.z;
  const eye = y + shot.eye + right.y * shot.side + forward.y * shot.back;
  let high = 1.836,
    low = -0.062;
  for (const runner of field ?? []) {
    if (runner.id === focus.id || runner.branchId !== focus.branchId) continue;
    offset.subVectors(runner.worldPos, focus.worldPos);
    const depth =
      range +
      (shot.x - offset.dot(right)) * Math.sin(theta) +
      (shot.z - offset.dot(forward)) * Math.cos(theta);
    const influence =
      (1 - smoothstep(offset.length(), 4.452, 8.752)) * smoothstep(depth, 1.03, 3.11);
    const scale = range / Math.max(depth, 0.789);
    high = Math.max(high, lerp(1.836, eye + (offset.y + 1.875 - eye) * scale, influence));
    low = Math.min(low, lerp(-0.062, eye + (offset.y - 0.048 - eye) * scale, influence));
  }
  const delta = ((low + high) * 0.5 - 0.099 - y) * crowd;
  const required = radToDeg(2 * Math.atan(((high - low) * 0.623) / range));
  return {
    ...shot,
    y: shot.y + delta,
    eye: shot.eye - delta,
    fov: lerp(shot.fov, Math.max(shot.fov, required), crowd),
  };
};
