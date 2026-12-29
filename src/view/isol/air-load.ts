import * as THREE from 'three';
import type { AthleteFrame } from '../athlete-cue';
import type { Performance } from './performance';
import { joint } from './slot';
import type { Transfer } from './transfer';

const { clamp, smoothstep } = THREE.MathUtils;

export function airLoad(root: THREE.Group) {
  const head = joint(root, 'Head');
  const chest = joint(root, 'Rib');
  const belt = joint(root, 'Yoke');
  const inverse = new THREE.Quaternion();
  const down = new THREE.Vector3();
  const velocity = new THREE.Vector3();
  const sideways = new THREE.Vector3();
  const previous = new THREE.Vector3();
  const acceleration = new THREE.Vector3();

  return (frame: AthleteFrame, pose: Performance, weight: Transfer, rate: number) => {
    const { runner: r, speed } = frame;
    // Differentiate translation in the world. Turning at constant speed
    // still pulls on the knot. A seek has no incoming velocity sample.
    const across = clamp(r.lateralVel, -speed, speed);
    const along = Math.sqrt(Math.max(0, speed * speed - across * across));
    velocity.copy(r.forward).multiplyScalar(along).addScaledVector(sideways.copy(r.right), across);
    acceleration.subVectors(velocity, previous).multiplyScalar(rate).clampLength(0, 12);
    previous.copy(velocity);

    // The authored cycle includes wind at its own pace. A runner ahead
    // shelters the cloth from the air, never from the acceleration.
    const { jog, runDrive, fullSprint } = pose.gait;
    const nominal = jog * 3.57 + runDrive * 6.825 + fullSprint * 10.5;
    const wind = 1 - 0.42 * (r.strideLoad?.shelter ?? 0);
    const pressure = ((speed * wind) ** 2 - nominal ** 2) / 10.5 ** 2;
    const drift = acceleration.dot(r.right) / 9.81 + (across * speed * wind ** 2) / 10.5 ** 2;
    const surge = acceleration.dot(r.forward) / 9.81;
    const effort = 0.32 * weight.push - 0.22 * weight.load + 0.18 * pose.release;
    const active =
      (frame.cue === 'launch' ? smoothstep(frame.time, 0, 0.18) : pose.fade) *
      (frame.reduced ? 0.37 : 1);
    const pulse = active * wind * Math.min(speed / 10.5, 1);
    // Keep the tied arch. As the slipstream or run-out unloads the long
    // ponytail, let the first free bend settle before the last links.
    const drop = 0.28 * pose.fade * active * (1 - smoothstep(speed * wind, 3, 7.3));

    // Local +X is the runner's left. Measure only the tilt away from
    // level under gravity. The hanging length is already in the keys.
    function pull(socket: THREE.Bone, drag: number, inertia: number, sag: number) {
      down.set(0, -1, 0).applyQuaternion(socket.getWorldQuaternion(inverse).invert());
      const lift = pressure * drag + surge * inertia - sag * down.z + effort;
      const side = drift * inertia + sag * down.x;
      return {
        lift: active * clamp(lift, -1, 1),
        drift: active * clamp(side, -1, 1),
      };
    }

    return {
      pulse,
      drop,
      hair: pull(head, 0.7, 0.66, 1.38),
      silk: pull(head, 1.12, 0.46, 0.82),
      hood: pull(chest, 0.48, 0.77, 0.42),
      hem: pull(belt, 0.58, 0.51, 0.59),
    };
  };
}
