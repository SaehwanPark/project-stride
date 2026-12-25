import * as THREE from 'three';
import type { RunnerSnapshot } from '@shared/index';
import { FOOT_SOLE_HEIGHT, LEG_SHIN_LEN, LEG_THIGH_LEN } from './gait-solver';

interface LegRig {
  readonly bodyPivot: THREE.Group;
  readonly legL: THREE.Group;
  readonly legR: THREE.Group;
  readonly shinL: THREE.Group;
  readonly shinR: THREE.Group;
  readonly footL: THREE.Group;
  readonly footR: THREE.Group;
}

const down = new THREE.Vector3(0, -1, 0);
const up = new THREE.Vector3();
const forward = new THREE.Vector3();
const across = new THREE.Vector3();
const ankle = new THREE.Vector3();
const hip = new THREE.Vector3();
const knee = new THREE.Vector3();
const direction = new THREE.Vector3();
const pole = new THREE.Vector3();
const basis = new THREE.Matrix4();
const rotation = new THREE.Quaternion();
const parent = new THREE.Quaternion();
const scratch = new THREE.Vector3();

const orient = (bone: THREE.Group, start: THREE.Vector3, end: THREE.Vector3) => {
  bone.parent!.getWorldQuaternion(parent).invert();
  scratch.subVectors(end, start).normalize().applyQuaternion(parent);
  bone.quaternion.setFromUnitVectors(down, scratch);
};

// Solve in world space after all hip twist, bank and slope rotations. Preserve segment lengths.
export const plantShoe = (rig: LegRig, runner: RunnerSnapshot, phase: number) => {
  const step = runner.lastContact;
  if (!step || runner.finishTick !== null || runner.speed < 2.5) return false;
  const left = step.foot === 'left';
  const progress = phase - (left ? 0 : 0.5);
  if (progress < 0 || progress >= step.stance) return false;
  const leg = left ? rig.legL : rig.legR;
  const shin = left ? rig.shinL : rig.shinR;
  const shoe = left ? rig.footL : rig.footR;
  up.copy(step.up);
  forward.copy(step.forward);
  across.crossVectors(up, forward).normalize();
  forward.crossVectors(across, up).normalize();
  const push = THREE.MathUtils.smoothstep(progress / step.stance, 0.38, 1);
  const pitch = push * 0.5;
  basis.makeBasis(across, up, forward);
  rotation.setFromRotationMatrix(basis);
  rotation.multiply(parent.setFromAxisAngle(scratch.set(1, 0, 0), pitch));
  scratch.set(0, -FOOT_SOLE_HEIGHT, 0.14).applyQuaternion(rotation);
  ankle.copy(step.contact).addScaledVector(up, 0.029).sub(scratch);
  leg.getWorldPosition(hip);

  const reach = LEG_THIGH_LEN + LEG_SHIN_LEN - 0.003;
  const horizontal = Math.hypot(hip.x - ankle.x, hip.z - ankle.z);
  const drop = Math.max(
    0,
    hip.y - ankle.y - Math.sqrt(Math.max(0, reach * reach - horizontal * horizontal)),
  );
  if (drop > 0) {
    rig.bodyPivot.position.y -= drop;
    leg.getWorldPosition(hip);
  }
  direction.subVectors(ankle, hip);
  const length = Math.max(0.01, direction.length());
  direction.divideScalar(length);
  const along = (length * length + LEG_THIGH_LEN ** 2 - LEG_SHIN_LEN ** 2) / (2 * length);
  pole.copy(forward).addScaledVector(direction, -forward.dot(direction)).normalize();
  knee
    .copy(hip)
    .addScaledVector(direction, along)
    .addScaledVector(pole, Math.sqrt(Math.max(0, LEG_THIGH_LEN ** 2 - along ** 2)));
  orient(leg, hip, knee);
  orient(shin, knee, ankle);
  shin.getWorldQuaternion(parent).invert();
  shoe.quaternion.multiplyQuaternions(parent, rotation);
  return true;
};
