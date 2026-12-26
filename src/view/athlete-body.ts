import * as THREE from 'three';

const { DEG2RAD } = THREE.MathUtils;

// Each line is an additive correction in game axes. Read the unmodified
// world frames before changing a parent, then write from hips to wrists.
export const createBody = (root: THREE.Group) => {
  const orientation = new THREE.Quaternion(),
    undo = orientation.clone(),
    turn = undo.clone();
  const angles = new THREE.Euler(0, 0, 0, 'YZX');
  const requireBone = (name: string) => {
    const joint = root.getObjectByName(name);
    if (!(joint instanceof THREE.Bone)) throw new Error('Missing athlete joint ' + name);
    return joint;
  };
  const reads: (() => void)[] = [];
  const bind = (name: string, side = '', count = 1) => {
    const bone = requireBone(name + side);
    const parent = bone.parent;
    if (!parent) throw new Error('Unparented athlete joint ' + name);
    const original = bone.quaternion.clone();
    const value = new THREE.Quaternion();
    const helpers = Array.from({ length: count - 1 }, (_, i) => requireBone(name + (i + 1) + side));
    reads.push(() => {
      bone.getWorldQuaternion(value).premultiply(undo);
    });
    return (pitch = 0, yaw = 0, roll = 0) => {
      angles.set(pitch * DEG2RAD, yaw * DEG2RAD, roll * DEG2RAD);
      turn.setFromEuler(angles);
      parent
        .getWorldQuaternion(bone.quaternion)
        .invert()
        .multiply(orientation)
        .multiply(turn)
        .multiply(value);
      for (let i = 0; i < helpers.length; i++)
        helpers[i]?.quaternion.slerpQuaternions(original, bone.quaternion, (i + 1) / count);
    };
  };
  const pelvis = requireBone('Pelvis');
  const limb = (side: 'L' | 'R') => ({
    shoulder: bind('Clavicle', side),
    upper: bind('Arm', side, 4),
    lower: bind('Forearm', side, 5),
    hand: bind('Hand', side),
    thigh: bind('Thigh', side, 4),
    calf: bind('Shin', side, 6),
    foot: bind('Foot', side),
  });
  return {
    start() {
      root.getWorldQuaternion(orientation);
      undo.copy(orientation).invert();
      for (const read of reads) read();
    },
    move(across: number, height: number, ahead: number) {
      pelvis.position.x += across;
      pelvis.position.y += height;
      pelvis.position.z += ahead;
    },
    pelvis: bind('Pelvis'),
    spine: bind('Spine'),
    chest: bind('Rib'),
    neck: bind('Neck'),
    head: bind('Head'),
    left: limb('L'),
    right: limb('R'),
  };
};
export type Body = ReturnType<typeof createBody>;
