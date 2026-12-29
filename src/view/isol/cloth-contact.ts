import * as THREE from 'three';
import { joint } from './slot';

const { clamp, smoothstep } = THREE.MathUtils;

// Keep the locks together as they approach the back of the moving hood.
// In the Hood frame the fabric reaches 98 mm behind the seam, and the
// thickest locks add another 20 mm. The knot and bow remain on the head.
export function hoodContact(model: THREE.Group) {
  const hood = joint(model, 'Hood');
  const knot = joint(model, 'TailKnot');
  const roots: THREE.Bone[] = [];
  const points: THREE.Bone[] = [];
  knot.traverse((bone) => {
    if (!(bone instanceof THREE.Bone) || !bone.name.startsWith('Lock')) return;
    if (bone.parent === knot) roots.push(bone);
    else points.push(bone);
  });
  const local = new THREE.Matrix4();
  const origin = new THREE.Vector3();
  const p = new THREE.Vector3();
  const axis = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const q = new THREE.Quaternion();

  return () => {
    hood.updateWorldMatrix(true, false);
    knot.updateWorldMatrix(true, true);
    local.copy(hood.matrixWorld).invert();
    origin.setFromMatrixPosition(knot.matrixWorld).applyMatrix4(local);
    let open = 0;
    for (const bone of points) {
      p.setFromMatrixPosition(bone.matrixWorld).applyMatrix4(local);
      if (p.z <= -0.123 || p.y > 0.064) continue;
      const top = 1 - smoothstep(p.y, 0.004, 0.064);
      const side = 1 - smoothstep(Math.abs(p.x), 0.086, 0.15);
      const angle = Math.atan2(p.z + 0.123, Math.max(0.16, origin.y - p.y));
      open = Math.max(open, top * side * angle);
    }
    if (open <= 0) return;
    knot.getWorldQuaternion(q).invert().multiply(hood.getWorldQuaternion(turn));
    axis.set(1, 0, 0).applyQuaternion(q);
    turn.setFromAxisAngle(axis, Math.min(0.45, open * 1.1));
    for (const root of roots) root.quaternion.premultiply(turn);
  };
}

// Follow the solved thigh, including the difference between the uphill
// and downhill legs. Work in the waistband frame so the seam stays fixed.
export function hemContact(model: THREE.Group) {
  const belt = joint(model, 'Yoke');
  const legs = ['L', 'R'].map((side) => ({
    hip: joint(model, 'Thigh' + side),
    knee: joint(model, 'Shin' + side),
    x: 0,
    angle: 0,
  }));
  const folds: { fold: THREE.Bone; edge: THREE.Bone }[] = [];
  for (let i = 1; i <= 32; i++) {
    const suffix = String(i).padStart(2, '0');
    const fold = joint(model, 'Fold' + suffix);
    if (fold.position.z > 0) folds.push({ fold, edge: joint(model, 'Edge' + suffix) });
  }
  const local = new THREE.Matrix4();
  const start = new THREE.Vector3();
  const delta = new THREE.Vector3();
  const turn = new THREE.Quaternion();
  const axis = new THREE.Vector3(-1, 0, 0);
  return () => {
    belt.updateWorldMatrix(true, false);
    local.copy(belt.matrixWorld).invert();
    for (const leg of legs) {
      leg.hip.getWorldPosition(start).applyMatrix4(local);
      leg.knee.getWorldPosition(delta).applyMatrix4(local).sub(start);
      leg.x = start.x + 0.28 * delta.x;
      const pitch = Math.atan2(delta.z, -delta.y);
      // When the thigh lies almost level it also presses on the inner
      // pleats near the seam. Give the fitted shorts room at that crest.
      leg.angle = pitch + 0.19 * smoothstep(pitch, 1.05, 1.42);
    }
    for (const { fold, edge } of folds) {
      delta.copy(edge.position).applyQuaternion(fold.quaternion);
      const pitch = Math.atan2(delta.z, -delta.y);
      let target = pitch;
      for (const leg of legs) {
        const offset = fold.position.x - leg.x;
        const high = smoothstep(leg.angle, 1.56, 1.73);
        const depth = leg.angle + 0.1 + 0.047 * high;
        target = Math.max(target, depth - (100 - 26 * high) * offset * offset);
      }
      // A knee above the belt line can carry the centre pleat beyond
      // horizontal. Leave the side folds some travel to meet that crest.
      const lift = clamp(Math.min(1.87, target) - pitch, 0, 1.21);
      if (lift > 0) fold.quaternion.premultiply(turn.setFromAxisAngle(axis, lift));
    }
  };
}
