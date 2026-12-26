import * as THREE from 'three';
import type { Vec3 } from '@shared/index';
import { floorContact, type GroundIndex } from '@sim/ground';
import { stairLanding, treadPoint } from '@sim/tread';
import { pathSample } from '@sim/physics/passing-path';
import type { AthleteFrame } from './athlete-cue';

const { smoothstep } = THREE.MathUtils;
export const lead = (length: number) => 0.11 + Math.min(0.42, 0.08 * length);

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

export const stairPath = (frame: AthleteFrame, length: number, t: number) => {
  const { track, runner: r } = frame;
  const lane = track.branches.get(r.branchId)?.samples ?? track.samples;
  const target = pathSample(
    track,
    r.branchId,
    r.s + (r.pathOffset ?? 0) + lead(length) - t * length,
  );
  const landing = stairLanding(lane, target);
  return { landing, lane, advance: landing.s - target.s, target };
};

// Approach at the height of the upcoming tread and let the hips travel
// over the foot before recovery. The runner's spline stays continuous.
export const transfer = (frame: AthleteFrame, strideLen: number, pelvis: THREE.Bone) => {
  const { runner: r, phase } = frame;
  if (r.surface !== 'stairs') return 0;
  const t = ((phase + 0.25) % 0.5) - 0.25;
  if (t < -0.21 || t > 0.24) return 0;
  const { lane, landing, advance, target } = stairPath(frame, strideLen, t);
  const shift =
    target.surface === 'stairs'
      ? advance * smoothstep(t, -0.21, -0.012) * (1 - smoothstep(t, 0.031, 0.24))
      : 0;
  if (r.slope > 0.013) {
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
