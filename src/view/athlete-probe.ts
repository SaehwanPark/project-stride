import * as THREE from 'three';
import { fieldStride, isolStride } from '@sim/isol-stride';
import { straightStride } from '@sim/straight';
import { DECK_LIFT } from '@sim/tread';
import { toeSupport } from './athlete-stairs';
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
    const points = (station: string) => {
      const a = find(station + 'Medial' + side);
      const b = find(station + 'Lateral' + side);
      return (out: THREE.Vector3) => {
        part.getVertexPosition(a, out);
        part.getVertexPosition(b, spare);
        return out.lerp(spare, 0.5).applyMatrix4(part.matrixWorld);
      };
    };
    const span = new THREE.Vector3();
    for (const edge of ['Medial', 'Lateral']) {
      span.add(spare.fromArray(part.userData['Tip' + edge + side]));
      span.sub(spare.fromArray(part.userData['Ball' + edge + side]));
    }
    return {
      heel: points('Heel'),
      ball: points('Ball'),
      tip: points('Tip'),
      span: span.multiplyScalar(0.5),
    };
  };
  return { left: locate('L'), right: locate('R') };
};

const { RAD2DEG } = THREE.MathUtils;
const coords = ({ x, y, z }: THREE.Vector3) => ({ x, y, z });

export const createProbe = (
  root: THREE.Group,
  shoes: ReadonlyMap<string, THREE.SkinnedMesh>,
  crown = 0.253,
) => {
  const hip = root.getObjectByName('Pelvis')!;
  const leg = (suffix: 'L' | 'R') => {
    const thigh = root.getObjectByName('Thigh' + suffix);
    const ankle = root.getObjectByName('Foot' + suffix);
    if (!thigh || !ankle) throw new Error('Missing leg landmarks ' + suffix);
    return { thigh, ankle };
  };
  const legs = { left: leg('L'), right: leg('R') };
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
    normal = new THREE.Vector3(),
    anchor = new THREE.Vector3(),
    pressure = new THREE.Vector3(),
    tip = new THREE.Vector3();
  let current: AthleteFrame;
  let weight = 0;
  let toe: 'left' | 'right' | undefined;
  const foot = (side: 'left' | 'right', out: THREE.Vector3) => {
    const rubber = pads.get(current.runner.shoeId);
    if (!rubber) throw new Error('Missing shoe landmarks');
    return rubber[side][side === toe ? 'tip' : 'ball'](out);
  };
  return {
    update(frame: AthleteFrame, run: number) {
      current = frame;
      weight = run;
      const step = frame.runner.lastContact;
      toe = undefined;
      if (step?.surface === 'stairs') {
        temp.copy(step.contact);
        temp.y += DECK_LIFT;
        if (toeSupport(frame.track.floor, temp, step.forward, normal)) toe = step.foot;
      }
    },
    foot,
    leg(side: 'left' | 'right', hip: THREE.Vector3, ankle: THREE.Vector3) {
      legs[side].thigh.getWorldPosition(hip);
      legs[side].ankle.getWorldPosition(ankle);
    },
    shade(
      side: 'left' | 'right',
      rear: THREE.Vector3,
      middle: THREE.Vector3,
      front: THREE.Vector3,
    ) {
      const sole = pads.get(current.runner.shoeId)?.[side];
      if (!sole) return false;
      sole.heel(rear);
      sole.ball(middle);
      sole.tip(front);
      return true;
    },
    bounds(bottom: THREE.Vector3, top: THREE.Vector3) {
      foot('left', left);
      foot('right', right);
      bottom.copy(left.y < right.y ? left : right);
      root.getWorldQuaternion(rig).invert();
      head();
      top.set(0, crown, 0).applyQuaternion(q).applyQuaternion(rig.invert());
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
      let supportErrorCm: number | null = null;
      if (step && runner.finishTick === null && progress >= 0 && progress < step.stance) {
        const ball = step.foot === 'left' ? left : right;
        normal.copy(step.up);
        const separation = (point: THREE.Vector3) => {
          temp.copy(ball).sub(point);
          return temp.addScaledVector(normal, -temp.dot(normal)).length() * 100;
        };
        // Measure the skinned sole independently of IK. Keep the raw ball
        // excursion and also follow the pressure point onto the toe.
        error = separation(anchor.copy(step.contact));
        const sole = pads.get(runner.shoeId)![step.foot];
        const roll =
          runner.isPlayer && toe !== step.foot
            ? THREE.MathUtils.smoothstep(progress / step.stance, 0.7, 0.83)
            : 0;
        pressure.copy(ball);
        if (roll) {
          pressure.lerp(sole.tip(tip), roll);
          const span = (current.treadTransfer ?? current.flyingStraight)?.[step.foot] ?? sole.span;
          anchor.addScaledVector(temp.copy(step.forward), roll * span.z);
          anchor.addScaledVector(
            temp.crossVectors(normal, step.forward).normalize(),
            roll * span.x,
          );
        }
        temp.subVectors(pressure, anchor);
        supportErrorCm = temp.addScaledVector(normal, -temp.dot(normal)).length() * 100;
      }
      const surface = runner.groundHeight;
      const player = current.flyingStraight
        ? straightStride
        : runner.isPlayer
          ? isolStride(speed, runner.style, runner.strideLoad, current.track.metric)
          : undefined;
      const gait = player ?? fieldStride(speed, runner.style, current.track.metric);
      const stance = step?.stance ?? player?.stance ?? Math.min(0.16, 0.84 / gait.strideLen);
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
        supportErrorCm,
        supportPoint: supportErrorCm === null ? null : coords(anchor),
        phase01: phase,
        isFlight: Math.min(left.y, right.y) > surface + 0.04,
        flightRatio: speed < 0.25 ? 0 : 1 - 2 * stance,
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
