import * as THREE from 'three';
import { computeBlendedStrideMeta } from '@sim/constants';
import { lead } from '@sim/physics/foot-placement';
import { stairPath, toeSupport, transfer } from './athlete-stairs';
import { floorContact } from '@sim/ground';
import { DECK_LIFT, treadPoint } from '@sim/tread';
import type { AthleteFrame } from './athlete-cue';
import { createLeg } from './athlete-leg';
import { rubberRack, type Sole } from './athlete-sole';
import { coastStep, type Support } from './run-out';

type Gait = ReturnType<typeof computeBlendedStrideMeta>;
type Step = Support | undefined;
type Rack = ReadonlyMap<string, THREE.SkinnedMesh>;
const { smoothstep } = THREE.MathUtils;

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
    let tip = false;
    if (event?.surface === 'stairs') {
      tip = toeSupport(floor, point, front, probe);
      // The previous step can be higher under the heel than under the ball.
      probe.copy(point).addScaledVector(front, -0.162);
      const raised =
        (floorContact(floor, probe)?.height ?? probe.y - DECK_LIFT) - probe.y + DECK_LIFT;
      pitch = Math.max(pitch, Math.min(0.48, raised / 0.134));
    }
    rot.copy(basis).multiply(temp.setFromAxisAngle(xAxis, tip ? Math.max(0.245, pitch) : pitch));
    aim.copy(point).sub(tip ? sole.end(rot, flex) : sole.pivot(rot, flex));
  };

  // Predict the tread until a real event exists. Keep the toe behind
  // the vertical face until the calf has lifted the shoe clear.
  const arc = (
    frame: AthleteFrame,
    meta: Gait,
    t: number,
    end: number,
    sole: Sole,
    step: Step,
    wide: number,
    pitch: number,
  ) => {
    const { runner: r, track } = frame;
    const { lane, landing: predicted } = stairPath(frame, meta.strideLen, t);
    if (predicted.surface !== 'stairs' && !step) return;
    const free = Math.max(-t, t - end);
    const glide = 1 - smoothstep(free, 0, t < 0 ? 0.116 : 0.115);
    if (!glide) return;
    const forward = step?.forward ?? predicted.forward;
    point.copy(step?.contact ?? treadPoint(lane, predicted, r.d - x * wide));
    point.y = (floorContact(track.floor, point)?.height ?? point.y) + DECK_LIFT;
    const tip = toeSupport(track.floor, point, forward, probe);
    up.copy(step?.up ?? predicted.up).normalize();
    front.copy(forward).normalize();
    side.crossVectors(up, front).normalize();
    q.setFromRotationMatrix(axes.makeBasis(side, up, front));
    q.multiply(temp.setFromAxisAngle(xAxis, tip ? Math.max(0.245, pitch) : Math.max(0, pitch)));
    rot.slerp(q, glide);
    probe.copy(point).sub(tip ? sole.end(rot, flex) : sole.pivot(rot, flex));
    probe.y += free * (t < 0 ? 1.62 : 2.42);
    if (t < 0) {
      const drop = Math.min(0.207, Math.max(0, r.worldPos.y - point.y));
      if (r.slope <= 0.01) {
        probe.y += drop * smoothstep(free, 0, 0.105);
        probe.addScaledVector(front, Math.min(0.078, free * 0.62));
      } else probe.addScaledVector(front, free * (-meta.strideLen + 1.14));
    } else {
      const lift = tip ? 1 : Math.min(1, Math.max(0, (point.y - r.worldPos.y) * -5));
      const delay = lift * smoothstep(free, 0, 0.043);
      probe.addScaledVector(front, (r.slope > 0.01 ? -0.7 : 0.56) * free - 0.113 * delay);
      probe.y += 0.121 * delay;
    }
    aim.lerp(probe, glide);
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

  return (frame: AthleteFrame, meta: Gait, shift: number, step: Step) => {
    const { runner: r, cue, phase, track } = frame;
    const sole = rack(r.shoeId);
    const t = ((phase + (left ? 0.25 : 0.75)) % 1) - 0.25;

    const event = step && step.foot === (left ? 'left' : 'right') && t >= 0 ? step : undefined;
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
        aim.addScaledVector(side, (cross - point.copy(aim).sub(r.worldPos).dot(side)) * weight);
        aim.addScaledVector(front, ((t > 0 ? -1 : 1) * advance + 0.13 * shift) * weight);
        if (!r.treadGoal && cue === 'run') {
          const gap = Math.max(-t, t - end);
          const smooth = 1 - smoothstep(gap, 0, 0.058);
          const anchor = sole.pivot(rot, flex);
          // Bridge the free ankle and the loaded rubber after a change in torso pitch.
          const offset = delta.copy(aim).add(anchor).sub(r.worldPos);
          const toeZ =
            t < 0
              ? toe + Math.min(meta.strideLen, 5.5) * gap
              : toe - end * meta.strideLen - 3.7 * gap;
          if (r.runOut && event && t >= end) {
            const fresh = 1 - smoothstep(gap, 0, 0.047);
            const bridge = point.copy(event.contact).sub(r.worldPos).dot(front) - 4 * gap;
            aim.addScaledVector(
              front,
              (THREE.MathUtils.lerp(toeZ, bridge, fresh) - offset.dot(front)) * smooth,
            );
          } else aim.addScaledVector(front, (toeZ - offset.dot(front)) * smooth);
          aim.addScaledVector(up, (gap * (t < 0 ? 3.1 : 3.47) + 0.002 - offset.dot(up)) * smooth);
        }
        if (r.treadGoal) {
          const next = step && step.foot === (left ? 'left' : 'right') ? step : undefined;
          arc(frame, meta, t, end, sole, next, wide, pitch);
          if (t > end && r.slope > 0.01)
            aim.y +=
              smoothstep(t - end, 0, 0.076) * 0.098 * (1 - smoothstep(t - end, 0.076, 0.128));
        }
      }
    }
    // Shorten the airborne leg in the direction the athlete is reaching.
    if (!plant && r.treadGoal && r.slope <= 0.01) {
      delta.subVectors(aim, hip);
      const length = delta.length();
      if (length > reach - 0.001) aim.copy(hip).addScaledVector(delta, (reach - 0.001) / length);
    }
    const stairs = r.surface === 'stairs' || event?.surface === 'stairs';
    if (aim.y - r.worldPos.y < (stairs ? 0.536 : 0.392) || plant) {
      const gap = sole.clearance(track.floor, aim, rot, flex, r.worldPos.y, stairs);
      if (Number.isFinite(gap)) aim.y += plant ? 0.0018 - gap : Math.max(0, 0.002 - gap);
    }
    if (aim.distanceToSquared(at) < 1e-12 && weight === 0) return;
    limit(plant);
    // Keep the inside knee clear when the pelvis travels across a fixed step.
    const lateral = delta.subVectors(aim, hip).dot(side);
    const pole =
      x *
      Math.min(0.41, Math.max(0, -x * lateral - 0.011) * 2.94) *
      smoothstep(t, -0.053, 0.045) *
      (1 - smoothstep(t, 0.121, end + 0.13));
    leg.bend(aim, basis, rot, pole);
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
    const shift = transfer(frame, gait.strideLen, pelvis);
    // Move the mass over the approaching shoe before the heel descends.
    if (frame.cue === 'run' && !frame.runner.treadGoal) {
      const t = ((frame.phase + 0.25) % 0.5) - 0.25;
      const k = smoothstep(t, -0.112, -0.024) * (1 - smoothstep(t, 0.001, 0.101));
      pelvis.position.z += 0.058 * k;
      pelvis.position.y -= 0.026 * k;
    }
    const step =
      coastStep(frame.track, frame.runner, frame.phase, gait.strideLen) ?? frame.runner.lastContact;
    if (step?.foot === 'right') {
      right(frame, gait, shift, step);
      left(frame, gait, shift, step);
    } else {
      left(frame, gait, shift, step);
      right(frame, gait, shift, step);
    }
  };
};
