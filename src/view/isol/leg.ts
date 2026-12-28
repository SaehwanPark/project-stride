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
    ankle = vector();
  const inverse = rotation(),
    delta = vector();
  const reach = a + b - 0.0004;
  return {
    foot,
    toe,
    place(target: THREE.Vector3, shoe: THREE.Quaternion, loaded: boolean) {
      thigh.read(hip);
      shin.read(knee);
      foot.read(ankle);
      axis.subVectors(target, hip);
      const length = Math.max(0.001, axis.length());
      axis.divideScalar(length);
      const distance = Math.min(reach, length);
      if (length > reach) {
        if (loaded) {
          // Keep the stamped pad fixed. Move the root only by the reach
          // shortfall. Ordinary level strides keep their keyed root.
          delta.copy(axis).multiplyScalar(length - reach);
          hip.add(delta);
          knee.add(delta);
          root.getWorldQuaternion(inverse).invert();
          pelvis.position.add(delta.applyQuaternion(inverse));
        } else target.copy(hip).addScaledVector(axis, reach);
      }

      // Preserve the animated pole and the twist of each link. Neither
      // thigh nor shin is vertical in the S67 bind stance.
      pole.subVectors(knee, hip);
      pole.addScaledVector(axis, -axis.dot(pole));
      if (pole.lengthSq() < 1e-7) {
        pole.set(0, 0, 1).applyQuaternion(root.getWorldQuaternion(inverse));
        pole.addScaledVector(axis, -axis.dot(pole));
      }
      const mid = (a * a - b * b + distance * distance) / (2 * distance);
      const bend = Math.sqrt(Math.max(0, a * a - mid * mid));
      knee.copy(hip).addScaledVector(axis, mid).addScaledVector(pole.normalize(), bend);
      thigh.aim(upper, hip, knee);
      shin.aim(lower, knee, target);
      foot.point(shoe);
    },
  };
}
