import * as THREE from 'three';

export function bone(root: THREE.Group, name: string) {
  const joint = root.getObjectByName(name);
  if (!(joint instanceof THREE.Bone)) throw new Error('Missing joint ' + name);
  return joint;
}

export function panel(root: THREE.Group, name: string) {
  const mesh = root.getObjectByName(name);
  if (!(mesh instanceof THREE.SkinnedMesh)) throw new Error('Missing surface ' + name);
  return mesh;
}

// Deltas are world rotations from each link's own rest matrix. The short
// intermediate links share their pivot with the main bone and follow its arc.
function segment(root: THREE.Group, name: string, side: string, sections: number) {
  const main = bone(root, name + side);
  const parent = main.parent!;
  const rest = main.getWorldQuaternion(new THREE.Quaternion());
  const inv = rest.clone().invert();
  const neutral = main.quaternion.clone();
  const helpers = Array.from({ length: sections - 1 }, (_, i) => bone(root, name + (i + 1) + side));
  const local = new THREE.Quaternion();
  return {
    at: main.getWorldPosition(new THREE.Vector3()),
    locate: (p: THREE.Vector3) => main.getWorldPosition(p),
    read: (q: THREE.Quaternion) => main.getWorldQuaternion(q).multiply(inv),
    set(q: THREE.Quaternion) {
      parent.getWorldQuaternion(local).invert().multiply(q).multiply(rest);
      main.quaternion.copy(local);
      helpers.forEach((b, i) => b.quaternion.slerpQuaternions(neutral, local, (i + 1) / sections));
    },
  };
}

export type LegRig = 'split' | 'direct';

export function fittedLeg(root: THREE.Group, side: 'L' | 'R', rig: LegRig = 'split') {
  const direct = rig === 'direct';
  const thigh = segment(root, 'Thigh', side, direct ? 1 : 4),
    shin = segment(root, 'Shin', side, direct ? 1 : 6);
  const foot = segment(root, 'Foot', side, direct ? 1 : 3),
    toe = segment(root, 'Toe', side, 1);
  const a = thigh.at.distanceTo(shin.at),
    b = shin.at.distanceTo(foot.at);
  const axis = new THREE.Vector3(),
    knee = axis.clone(),
    hip = axis.clone(),
    ankle = axis.clone();
  const pole = axis.clone(),
    goal = axis.clone(),
    move = axis.clone(),
    to = axis.clone();
  const turn = new THREE.Quaternion(),
    upper = turn.clone(),
    lower = turn.clone();
  const pelvis = bone(root, 'Pelvis');
  const reach = direct ? Math.sqrt(a * a + b * b + 2 * a * b * Math.cos(0.28)) : a + b - 0.003;
  const front = axis.clone();
  return {
    foot,
    toe,
    place(target: THREE.Vector3, rotation: THREE.Quaternion, pressure: number) {
      thigh.locate(hip);
      shin.locate(knee);
      foot.locate(ankle);
      thigh.read(upper);
      shin.read(lower);
      axis.subVectors(target, hip);
      const d = Math.max(0.001, axis.length());
      axis.divideScalar(d);
      // M02 carries its own knee twist on one link. Ease the final
      // centimetre of extension into the hip, preserving a bent knee.
      const excess = direct ? Math.max(0, d - reach + 0.01) : 0;
      const length = Math.max(
        Math.abs(a - b) + 0.003,
        direct ? d - (excess * excess) / (0.01 + excess) : Math.min(reach, d),
      );
      // Inherit the pole and axial twist of the sampled stride, keeping the
      // toe under the runner on a low tread without straightening the knee.
      const x = (a * a - b * b + length * length) / (2 * length);
      pole.subVectors(knee, hip);
      move.subVectors(ankle, hip).normalize();
      pole.addScaledVector(move, -pole.dot(move));
      pole.addScaledVector(axis, -pole.dot(axis));
      if (direct) {
        front.set(0, 0, 1).applyQuaternion(root.getWorldQuaternion(turn));
        front.addScaledVector(axis, -front.dot(axis)).normalize();
        pole.addScaledVector(front, Math.max(0, 0.027 - pole.dot(front)));
      }
      pole.normalize();
      goal
        .copy(axis)
        .multiplyScalar(x)
        .addScaledVector(pole, Math.sqrt(Math.max(0, a * a - x * x)));
      move.subVectors(knee, hip).normalize();
      thigh.set(turn.setFromUnitVectors(move, to.copy(goal).normalize()).multiply(upper));
      move.subVectors(ankle, knee).normalize();
      to.copy(axis).multiplyScalar(length).sub(goal).normalize();
      shin.set(turn.setFromUnitVectors(move, to).multiply(lower));
      foot.set(rotation);
      if (d > length && pressure > 0) {
        root.getWorldQuaternion(turn).invert();
        pelvis.position.add(
          move
            .copy(axis)
            .multiplyScalar(pressure * Math.min(0.065, d - length))
            .applyQuaternion(turn),
        );
      }
    },
  };
}
