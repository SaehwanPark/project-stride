import { MathUtils, type Vector3 } from 'three';
import type { RunnerSnapshot } from '@shared/index';

// The low side camera is outside the main athlete. Test the whole arc,
// including the reach of a passing arm, before framing the stride.
const inFront = (p: RunnerSnapshot, focus: RunnerSnapshot, right: Vector3, forward: Vector3) => {
  if (p.id === focus.id) return false;
  const dx = p.worldPos.x - focus.worldPos.x,
    dz = p.worldPos.z - focus.worldPos.z;
  const side = dx * right.x + dz * right.z;
  const ahead = dx * forward.x + dz * forward.z;
  return (
    side > 0.11 &&
    side < 4.54 &&
    ahead > -0.72 &&
    ahead < 0.452 * side + 1.2 &&
    Math.abs(p.worldPos.y - focus.worldPos.y) < 0.91
  );
};

export const createStrideShot = () => {
  let blocked = false;
  let last = -1;
  return (
    age: number | undefined,
    focus: RunnerSnapshot,
    field: readonly RunnerSnapshot[] | undefined,
    right: Vector3,
    forward: Vector3,
    reduced: boolean,
  ) => {
    if (age === undefined) {
      last = -1;
      return null;
    }
    // Once a runner gets between lens and subject, stay behind the pack
    // for the remainder of this shot. Reset on a new cut or a rewind.
    if (last < 0 || age < last) blocked = false;
    last = age;
    blocked ||= field?.some((r) => inFront(r, focus, right, forward)) ?? false;
    if (blocked) return null;
    const progress = reduced ? 0.54 : MathUtils.smoothstep(age, 0.126, 1.197);
    const angle = 1.536 - 0.391 * progress;
    const distance = 4.088 - 0.277 * progress;
    return { side: Math.sin(angle) * distance, advance: Math.cos(angle) * distance };
  };
};
