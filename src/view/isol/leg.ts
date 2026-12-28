import * as THREE from 'three';
import { joint } from './slot';

const vector = () => new THREE.Vector3();
const rotation = () => new THREE.Quaternion();

// All local axes are identity at bind. Keep the bend strips on the
// same arc as their parent, including the two ankle helpers.
function link(root: THREE.Group, name: string, side: string, sections: number) {
  const bone = joint(root, name + side);
  const parent = bone.parent;
  if (!parent) throw new Error('Detached Iseol limb ' + name + side);
  const helpers = Array.from({ length: sections - 1 }, (_, i) =>
    joint(root, name + (i + 1) + side),
  );
  const inverse = rotation(),
    turn = rotation(),
    rest = rotation();
  const previous = rotation(),
    source = vector(),
    desired = vector();
  const point = (q: THREE.Quaternion) => {
    parent.getWorldQuaternion(inverse).invert();
    bone.quaternion.multiplyQuaternions(inverse, q);
    for (const [i, part] of helpers.entries()) {
      part.quaternion.slerpQuaternions(rest, bone.quaternion, (i + 1) / sections);
    }
  };
  return {
    at: bone.getWorldPosition(vector()),
    bone,
    read(out: THREE.Vector3) {
      bone.getWorldQuaternion(previous);
      return bone.getWorldPosition(out);
    },
    aim(axis: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) {
      source.copy(axis).applyQuaternion(previous);
      desired.subVectors(b, a).normalize();
      point(turn.setFromUnitVectors(source, desired).multiply(previous));
    },
    point,
  };
}

export function leg(root: THREE.Group, side: 'L' | 'R', pelvis: THREE.Bone) {
  const thigh = link(root, 'Thigh', side, 4),
    shin = link(root, 'Shin', side, 6);
  const foot = link(root, 'Foot', side, 3),
    toe = link(root, 'Toe', side, 1);
  const upper = shin.at.clone().sub(thigh.at),
    lower = foot.at.clone().sub(shin.at);
  const a = upper.length(),
    b = lower.length();
  upper.normalize();
  lower.normalize();
  const hip = vector(),
    knee = vector(),
    axis = vector(),
    pole = vector(),
    front = vector(),
    ankle = vector();
  const inverse = rotation(),
    delta = vector();
  // Keep a small bend even when a kerb is lower than the last sample.
  const reach = Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(0.315));
  const soft = 0.011;
  return {
    foot,
    toe,
    place(target: THREE.Vector3, shoe: THREE.Quaternion, pressure: number) {
      thigh.read(hip);
      shin.read(knee);
      foot.read(ankle);
      axis.subVectors(target, hip);
      const length = Math.max(0.001, axis.length());
      axis.divideScalar(length);
      // Ease into a bent-knee limit. A hard clamp at full length turns
      // a few millimetres of uneven pavement into a large knee reversal.
      const excess = Math.max(0, length - (reach - soft));
      const distance = Math.max(
        Math.abs(a - b) + 0.04,
        length - (excess * excess) / (soft + excess),
      );
      if (length > distance && pressure) {
        // Carry the pad with a bounded hip adjustment. Fade it away
        // through release so the free leg resumes its authored arc.
        delta.copy(axis).multiplyScalar(pressure * Math.min(0.048, length - distance));
        hip.add(delta);
        knee.add(delta);
        root.getWorldQuaternion(inverse).invert();
        pelvis.position.add(delta.applyQuaternion(inverse));
      }
      if (length !== distance) target.copy(hip).addScaledVector(axis, distance);

      // Preserve the animated pole and the twist of each link. Neither
      // thigh nor shin is vertical in the S67 bind stance.
      pole.subVectors(knee, hip);
      pole.addScaledVector(axis, -axis.dot(pole));
      front.set(0, 0, 1).applyQuaternion(root.getWorldQuaternion(inverse));
      front.addScaledVector(axis, -axis.dot(front)).normalize();
      // Near extension the keyed pole can cross through the hip-ankle
      // axis. Bias it toward the runner's front before that singularity.
      pole.addScaledVector(front, Math.max(0, 0.035 - pole.dot(front)));
      const mid = (a * a - b * b + distance * distance) / (2 * distance);
      const bend = Math.sqrt(Math.max(0, a * a - mid * mid));
      knee.copy(hip).addScaledVector(axis, mid).addScaledVector(pole.normalize(), bend);
      thigh.aim(upper, hip, knee);
      shin.aim(lower, knee, target);
      foot.point(shoe);
    },
  };
}
