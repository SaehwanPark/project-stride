import * as THREE from 'three';

// All absolute rotations below are deltas in the Y-up game frame. The
// exported bones do not share the same rest axes, even within a leg.
const segment = (root: THREE.Group, name: string, side: string, count: number) => {
  const find = (label: string) => {
    const bone = root.getObjectByName(label + side);
    if (!(bone instanceof THREE.Bone)) throw new Error('Missing ' + label + side);
    return bone;
  };
  const bone = find(name);
  const parent = bone.parent;
  if (!parent) throw new Error('Unparented ' + name + side);
  const bind = bone.getWorldQuaternion(new THREE.Quaternion());
  const inverse = bind.clone().invert();
  const base = bone.quaternion.clone();
  const at = bone.getWorldPosition(new THREE.Vector3());
  const target = bind.clone();
  const helpers = Array.from({ length: count - 1 }, (_, i) => find(name + (i + 1)));
  return {
    at,
    locate: (out: THREE.Vector3) => bone.getWorldPosition(out),
    rotation: (out: THREE.Quaternion) => bone.getWorldQuaternion(out).multiply(inverse),
    face(q: THREE.Quaternion) {
      parent.getWorldQuaternion(target).invert().multiply(q).multiply(bind);
      bone.quaternion.copy(target);
      for (let i = 0; i < helpers.length; i++) {
        helpers[i]?.quaternion.slerpQuaternions(base, bone.quaternion, (i + 1) / count);
      }
    },
  };
};

export const createLeg = (root: THREE.Group, side: 'L' | 'R') => {
  const thigh = segment(root, 'Thigh', side, 4);
  const shin = segment(root, 'Shin', side, 6);
  const foot = segment(root, 'Foot', side, 1);
  const toe = segment(root, 'Toe', side, 1);
  const a = thigh.at.distanceTo(shin.at);
  const b = shin.at.distanceTo(foot.at);
  const hip = new THREE.Vector3(),
    knee = hip.clone(),
    axis = hip.clone(),
    axisDown = hip.clone();
  const rotation = new THREE.Quaternion();
  const aim = (start: THREE.Vector3, end: THREE.Vector3, basis: THREE.Quaternion) => {
    axisDown.set(0, -1, 0).applyQuaternion(basis);
    return rotation
      .setFromUnitVectors(axisDown, axis.subVectors(end, start).normalize())
      .multiply(basis);
  };
  return {
    thigh,
    shin,
    foot,
    toe,
    reach: a + b,
    bend(ankle: THREE.Vector3, basis: THREE.Quaternion, shoe: THREE.Quaternion, pole: number) {
      thigh.locate(hip);
      axis.subVectors(ankle, hip);
      const d = Math.max(0.01, axis.length());
      axis.divideScalar(d);
      // Solve the triangle in the track-facing plane. Keep the knee
      // on the forward side when the ankle crosses behind the hip.
      const along = (a * a - b * b + d * d) / (2 * d);
      knee.set(pole, 0, 1).applyQuaternion(basis);
      knee
        .addScaledVector(axis, -knee.dot(axis))
        .normalize()
        .multiplyScalar(Math.sqrt(Math.max(0, a * a - along * along)))
        .addScaledVector(axis, along)
        .add(hip);
      thigh.face(aim(hip, knee, basis));
      shin.face(aim(knee, ankle, basis));
      foot.face(shoe);
    },
  };
};
export type Leg = ReturnType<typeof createLeg>;
