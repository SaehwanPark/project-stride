import * as THREE from 'three';
import { computeBlendedStrideMeta } from '@sim/constants';
import { sampleTrackAt } from '@sim/track-math';
import { floorContact } from '@sim/ground';
import { DECK_LIFT, stairLanding } from '@sim/tread';
import type { AthleteFrame } from './athlete-cue';
import { createLeg } from './athlete-leg';
import { rubberRack, type Sole } from './athlete-sole';

type Gait = ReturnType<typeof computeBlendedStrideMeta>;
type Step = AthleteFrame['runner']['lastContact'];
type Rack = ReadonlyMap<string, THREE.SkinnedMesh>;
const { smoothstep } = THREE.MathUtils;
const lead = (length: number) => 0.11 + Math.min(0.42, 0.08 * length);

// Translate the pelvis before contact, leaving rotation to the pose.
const stairTransfer = (frame: AthleteFrame, meta: Gait) => {
  const { track, phase, runner } = frame;
  const t = ((phase + 0.25) % 0.5) - 0.25;
  if (t < -0.21 || t > 0.24 || runner.surface !== 'stairs') return 0;
  const { strideLen } = meta;
  const mark = lead(strideLen);
  const target = sampleTrackAt(track, runner.branchId, runner.s + mark - t * strideLen);
  const lane = track.branches.get(runner.branchId)?.samples ?? track.samples;
  if (target.surface !== 'stairs') return 0;
  const advance = stairLanding(lane, target).s - target.s;
  const value =
    THREE.MathUtils.smoothstep(t, -0.21, -0.012) * (1 - THREE.MathUtils.smoothstep(t, 0.031, 0.24));
  return advance * value;
};

const makeFoot = (root: THREE.Group, pelvis: THREE.Bone, shoes: Rack, sign: 'L' | 'R') => {
  const leg = createLeg(root, sign);
  const rack = rubberRack(shoes, leg, sign);
  const left = sign === 'L',
    x = left ? 1 : -1;
  const at = new THREE.Vector3(),
    aim = at.clone(),
    hip = at.clone(),
    point = at.clone(),
    delta = at.clone();
  const front = at.clone(),
    side = at.clone(),
    up = at.clone(),
    probe = at.clone();
  const q = new THREE.Quaternion(),
    rot = q.clone(),
    flex = q.clone(),
    basis = q.clone(),
    temp = q.clone();
  const axes = new THREE.Matrix4();
  const xAxis = new THREE.Vector3(1, 0, 0);

  const orient = (frame: AthleteFrame, event: Step, weight: number) => {
    const r = frame.runner;
    up.copy(event?.up ?? r.up).normalize();
    side.crossVectors(up, event?.forward ?? r.forward).normalize();
    front.crossVectors(side, up).normalize();
    q.setFromRotationMatrix(axes.makeBasis(side, up, front));
    temp.copy(basis).invert().multiply(rot);
    delta.set(0, 0, 1).applyQuaternion(temp);
    basis.slerp(q, weight);
    return Math.atan2(-delta.y, delta.z);
  };

  const support = (frame: AthleteFrame, event: Step, sole: Sole, toe: number, pitch: number) => {
    const floor = frame.track.floor;
    if (event) point.copy(event.contact);
    else point.copy(frame.runner.worldPos).addScaledVector(front, toe).addScaledVector(side, 0.11);
    point.y = (floorContact(floor, point)?.height ?? point.y) + DECK_LIFT;
    if (event?.surface === 'stairs') {
      // The previous step can be higher under the heel than under the ball.
      probe.copy(point).addScaledVector(front, -0.162);
      const raised =
        (floorContact(floor, probe)?.height ?? probe.y - DECK_LIFT) - probe.y + DECK_LIFT;
      pitch = Math.max(pitch, Math.min(0.48, raised / 0.134));
    }
    rot.copy(basis).multiply(temp.setFromAxisAngle(xAxis, pitch));
    aim.copy(point).sub(sole.pivot(rot, flex));
  };

  const reach = leg.reach - 0.009;
  const limit = (plant: boolean) => {
    delta.subVectors(aim, hip);
    const length = delta.length();
    if (length <= reach) return;
    // Keep a small knee bend. Lower the pelvis for support, but shorten
    // a swing at the ankle so the free foot never drags the stance foot.
    if (plant) {
      root.getWorldQuaternion(temp).invert();
      pelvis.position.add(delta.multiplyScalar(1 - reach / length).applyQuaternion(temp));
    } else {
      aim.y = hip.y - Math.sqrt(Math.max(0, reach ** 2 - delta.x ** 2 - delta.z ** 2));
    }
  };

  return (frame: AthleteFrame, meta: Gait, shift: number) => {
    const { runner: r, cue, phase, track } = frame;
    const sole = rack(r.shoeId);
    const t = ((phase + (left ? 0.25 : 0.75)) % 1) - 0.25;
    const step = r.lastContact;
    const event =
      step && step.foot === (left ? 'left' : 'right') && t >= 0 && r.finishTick === null
        ? step
        : undefined;
    const end = event?.stance ?? Math.min(0.16, 0.84 / meta.strideLen);
    const ready = cue === 'grid' || cue === 'idle' || (cue === 'launch' && !step);
    const plant = (left && ready) || (event !== undefined && t < end);
    const weight = plant
      ? 1
      : ready
        ? 0
        : smoothstep(t, -0.16, -0.01) * (1 - smoothstep(t, end, end + 0.128));
    leg.foot.locate(at);
    leg.foot.rotation(rot);
    leg.toe.rotation(flex).premultiply(temp.copy(rot).invert());
    root.getWorldQuaternion(basis);
    leg.thigh.locate(hip);
    aim.copy(at);
    if (weight > 1e-5) {
      const pitch = orient(frame, event, weight);
      const toe = lead(meta.strideLen);
      if (plant) support(frame, event, sole, toe, pitch);
      else {
        const outside = r.locomotion.tag === 'corner_lean' && r.locomotion.side === x;
        const wide = outside ? 0.11 + 0.12 * Math.abs(r.leanAngle) : 0.11;
        const cross = event ? point.copy(event.contact).sub(r.worldPos).dot(side) : wide * x;
        const advance = meta.jog * 0.164 + toe - 0.53;
        aim.addScaledVector(side, (cross - x * 0.081) * weight);
        aim.addScaledVector(front, ((t > 0 ? -1 : 1) * advance + 0.13 * shift) * weight);
      }
    }
    if (aim.y - r.worldPos.y < 0.392 || plant) {
      const gap = sole.clearance(track.floor, aim, rot, flex, r.worldPos.y);
      if (Number.isFinite(gap)) aim.y += plant ? 0.0018 - gap : Math.max(0, 0.002 - gap);
    }
    if (aim.distanceToSquared(at) < 1e-12 && weight === 0) return;
    limit(plant);
    leg.bend(aim, basis, rot);
  };
};

export const soleController = (root: THREE.Group, shoes: Rack) => {
  const pelvis = root.getObjectByName('Pelvis');
  if (!(pelvis instanceof THREE.Bone)) throw new Error('Missing pelvis');
  const left = makeFoot(root, pelvis, shoes, 'L'),
    right = makeFoot(root, pelvis, shoes, 'R');
  return (frame: AthleteFrame) => {
    root.position.y = DECK_LIFT;
    const gait = computeBlendedStrideMeta(frame.speed, frame.runner.style);
    const shift = stairTransfer(frame, gait);
    pelvis.position.z += 0.88 * shift;
    pelvis.position.y -= 0.122 * Math.max(shift, 0);
    if (frame.runner.lastContact?.foot === 'right') {
      right(frame, gait, shift);
      left(frame, gait, shift);
    } else {
      left(frame, gait, shift);
      right(frame, gait, shift);
    }
  };
};
