import * as THREE from 'three';
import { computeBlendedStrideMeta } from '@sim/constants';
import type { AthleteFrame } from './athlete-cue';

// Find the original rubber vertex on either side of the flex line.
// GLTF exporters may split vertices during atlas or normal changes.
const readPads = (part: THREE.SkinnedMesh) => {
  const position = part.geometry.attributes.position!;
  const spare = new THREE.Vector3();
  const find = (id: string) => {
    const bind = new THREE.Vector3().fromArray(part.userData[id]);
    for (let i = 0; i < position.count; i++) {
      if (spare.fromBufferAttribute(position, i).distanceToSquared(bind) < 1e-11) return i;
    }
    throw new Error('Missing shoe landmark ' + id);
  };
  const locate = (side: 'L' | 'R') => {
    const medial = find('BallMedial' + side);
    const lateral = find('BallLateral' + side);
    return (out: THREE.Vector3) => {
      part.getVertexPosition(medial, out);
      part.getVertexPosition(lateral, spare);
      return out.lerp(spare, 0.5).applyMatrix4(part.matrixWorld);
    };
  };
  return { left: locate('L'), right: locate('R') };
};

const { RAD2DEG } = THREE.MathUtils;
const coords = ({ x, y, z }: THREE.Vector3) => ({ x, y, z });

export const createProbe = (root: THREE.Group, shoes: ReadonlyMap<string, THREE.SkinnedMesh>) => {
  const hip = root.getObjectByName('Pelvis')!;
  const rig = root.getWorldQuaternion(new THREE.Quaternion());
  const q = new THREE.Quaternion();
  const angles = (name: string) => {
    const bone = root.getObjectByName(name)!;
    const inverse = bone.getWorldQuaternion(new THREE.Quaternion()).invert();
    const value = new THREE.Euler(0, 0, 0, 'YZX');
    return () =>
      value.setFromQuaternion(bone.getWorldQuaternion(q).premultiply(rig).multiply(inverse));
  };
  const head = angles('Head');
  const chest = angles('Rib');
  const skull = root.getObjectByName('Head')!;
  const pads = new Map<string, ReturnType<typeof readPads>>();
  for (const [name, shoe] of shoes) pads.set(name, readPads(shoe));
  const left = new THREE.Vector3(),
    right = new THREE.Vector3(),
    temp = new THREE.Vector3(),
    normal = new THREE.Vector3();
  let current: AthleteFrame;
  let weight = 0;
  const foot = (side: 'left' | 'right', out: THREE.Vector3) =>
    pads.get(current.runner.shoeId)![side](out);
  return {
    update(frame: AthleteFrame, run: number) {
      current = frame;
      weight = run;
    },
    foot,
    bounds(bottom: THREE.Vector3, top: THREE.Vector3) {
      foot('left', left);
      foot('right', right);
      bottom.copy(left.y < right.y ? left : right);
      root.getWorldQuaternion(rig).invert();
      head();
      top.set(0, 0.253, 0).applyQuaternion(q).applyQuaternion(rig.invert());
      top.add(skull.getWorldPosition(temp));
    },
    read() {
      root.getWorldQuaternion(rig).invert();
      const neck = head();
      const torso = chest();
      const { runner, phase, speed } = current;
      const step = runner.lastContact;
      foot('left', left);
      foot('right', right);
      const progress = phase - (step?.foot === 'right' ? 0.5 : 0);
      let error = 0;
      if (step && runner.finishTick === null && progress >= 0 && progress < step.stance) {
        temp.copy(step.foot === 'left' ? left : right).sub(step.contact);
        normal.copy(step.up);
        error = temp.addScaledVector(normal, -temp.dot(normal)).length() * 100;
      }
      const surface = runner.groundHeight;
      const gait = computeBlendedStrideMeta(speed, runner.style);
      return {
        hipHeightM: root.worldToLocal(hip.getWorldPosition(temp)).y,
        torsoPitchDeg: torso.x * RAD2DEG,
        cornerRollDeg: -torso.z * RAD2DEG,
        headPitchDeg: neck.x * RAD2DEG,
        headRollDeg: neck.z * RAD2DEG,
        headYawDeg: neck.y * RAD2DEG,
        toeLWorld: coords(left),
        toeRWorld: coords(right),
        footSlideErrorCm: error,
        phase01: phase,
        isFlight: Math.min(left.y, right.y) > surface + 0.04,
        flightRatio: speed < 0.25 ? 0 : 1 - 2 * Math.min(0.16, 0.84 / gait.strideLen),
        activeClipWeights: {
          jog: weight * gait.jog,
          run_drive: weight * gait.runDrive,
          full_sprint: weight * gait.fullSprint,
          playbackRate: gait.cyclesPerSec / gait.nominalCps,
        },
        springWindStrength: THREE.MathUtils.smoothstep(speed, 0, 15.5),
        skirtMaxDeflectionDeg: 0,
      };
    },
  };
};
