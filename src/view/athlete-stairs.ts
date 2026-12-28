import * as THREE from 'three';
import type { Vec3 } from '@shared/index';
import { floorContact, type GroundIndex } from '@sim/ground';
import { treadPoint } from '@sim/tread';
import { placement, lead } from '@sim/physics/foot-placement';
import type { AthleteFrame } from './athlete-cue';

const { smoothstep } = THREE.MathUtils;

// Keep the pressure centre at the event. When the forefoot would hit
// a riser, bear the entire step on the toe pads instead of the flex line.
export const toeSupport = (
  floor: GroundIndex,
  contact: Vec3,
  forward: Vec3,
  probe: THREE.Vector3,
) => {
  probe.set(contact.x + 0.117 * forward.x, contact.y + 0.105, contact.z + 0.117 * forward.z);
  const next = floorContact(floor, probe);
  return next !== null && next.height > contact.y + 0.035;
};

export const stairPath = (frame: AthleteFrame, length: number, t: number, reach = lead(length)) => {
  const { track, runner: r } = frame;
  return placement(
    track,
    r.branchId,
    r.s + (r.pathOffset ?? 0) + reach - t * length,
    r.treadGoal,
  );
};

// Approach at the height of the upcoming tread and let the hips travel
// over the foot before recovery. The runner's spline stays continuous.
export const transfer = (frame: AthleteFrame, strideLen: number, pelvis: THREE.Bone) => {
  const { runner: r, phase } = frame;
  if (!r.treadGoal) return 0;
  const t = ((phase + 0.25) % 0.5) - 0.25;
  if (t < -0.21 || t > 0.24) return 0;
  const { lane, landing, advance } = stairPath(frame, strideLen, t);
  const shift =
    landing.surface === 'stairs'
      ? advance * smoothstep(t, -0.21, -0.012) * (1 - smoothstep(t, 0.031, 0.24))
      : 0;
  if (r.slope <= 0.013) {
    const predicted = treadPoint(lane, landing, r.d);
    const level = floorContact(frame.track.floor, predicted)?.height ?? predicted.y;
    const depth = Math.min(0.17, Math.max(0, r.worldPos.y - level + 0.009));
    const weight = smoothstep(t, -0.147, -0.004) * (1 - smoothstep(t, 0.034, 0.182));
    pelvis.position.y -= weight * depth * 0.756;
    pelvis.position.z += weight * 0.306 * depth;
  } else {
    const floor = treadPoint(lane, landing, r.d).y - r.worldPos.y;
    const rise = Math.min(0.132, r.slope);
    const dip = Math.min(0, floor - 0.013) - 0.23 * rise;
    const age = smoothstep(t, -0.16, -0.006) * (1 - smoothstep(t, 0.124, 0.234));
    pelvis.position.y += Math.max(-0.157, 0.77 * dip) * age;
    pelvis.position.z +=
      rise *
      (0.41 * smoothstep(t, -0.109, -0.006) * (1 - smoothstep(t, 0.018, 0.084)) -
        0.14 * smoothstep(t, 0.04, 0.083) * (1 - smoothstep(t, 0.14, 0.212)));
  }
  pelvis.position.z += 0.88 * shift;
  pelvis.position.y -= 0.122 * Math.max(shift, 0);
  return shift;
};
