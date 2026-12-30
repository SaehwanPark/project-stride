import * as THREE from 'three';
import { fieldStride } from '@sim/isol-stride';
import { floorContact } from '@sim/ground';
import { lead } from '@sim/physics/foot-placement';
import { DECK_LIFT, treadPoint } from '@sim/tread';
import type { AthleteFrame } from '../athlete-cue';
import { rubberRack } from '../athlete-sole';
import { stairPath, toeSupport, transfer } from '../athlete-stairs';
import { coastStep, type Support } from '../run-out';
import { bone, fittedLeg, type LegRig } from './bind';

const { smoothstep } = THREE.MathUtils;
type Rack = ReadonlyMap<string, THREE.SkinnedMesh>;

// Optional free-foot path from the last stamp. It has no authority over
// the planted contact, stair placements, or the first launch push.
type ReleaseArc = (gap: number) => { forward: number; lift: number };

function solveFoot(root: THREE.Group, shoes: Rack, id: 'L' | 'R', rig: LegRig, arc?: ReleaseArc) {
  const leg = fittedLeg(root, id, rig);
  const toe = rig === 'direct' ? bone(root, 'Toe' + id) : undefined;
  const pivot = new THREE.Vector3();
  const get = rubberRack(shoes, leg, id);
  const left = id === 'L',
    sign = left ? 1 : -1;
  const ankle = new THREE.Vector3(),
    mark = ankle.clone(),
    aim = ankle.clone(),
    scratch = ankle.clone();
  const up = ankle.clone(),
    front = ankle.clone(),
    side = ankle.clone(),
    ax = new THREE.Vector3(1, 0, 0);
  const rot = new THREE.Quaternion(),
    flex = rot.clone(),
    q = rot.clone(),
    surface = rot.clone();
  const basis = new THREE.Matrix4();
  return (frame: AthleteFrame, length: number, step: Support | undefined) => {
    const { phase, runner: r, track } = frame;
    // Passage releases the first left foot at 1.048 s. Once the race
    // contact ends, continue the initial lift until the keyed foot
    // has cleared the road. Otherwise the waiting toes plant twice.
    const liftOff = 0.5 * ((1.048 - 0.7) / 0.42) ** 2;
    const firstPush = toe && left && frame.cue === 'launch' && phase < 0.5 && step?.foot === 'left';
    const t = firstPush ? phase : ((phase + (left ? 0.25 : 0.75)) % 1) - 0.25;
    const event = step?.foot === (left ? 'left' : 'right') && t >= 0 ? step : undefined;
    const end = event?.stance ?? Math.min(0.16, 0.84 / length);
    const gap = Math.max(0, -t, t - end);
    const pressure = firstPush
      ? 1 - smoothstep(t, liftOff, 0.43)
      : 1 - smoothstep(gap, 0, t < 0 ? 0.086 : 0.073);
    const planted = gap === 0 && !!event;
    const sole = get(r.shoeId);
    // F01 has a flexible rubber front and a flat toe at contact.
    // Carry the roll through the toe link, then release into recovery.
    const roll =
      toe && event && !r.treadGoal && event.surface !== 'stairs'
        ? smoothstep(t / end, 0.65, 1) * pressure
        : 0;
    if (roll) toe?.rotateX(0.135 * roll);
    leg.foot.locate(ankle);
    leg.foot.read(rot);
    leg.toe.read(flex).premultiply(q.copy(rot).invert());
    aim.copy(ankle);
    let stairs = event?.surface === 'stairs' || r.surface === 'stairs';
    if (pressure > 0) {
      up.copy(event?.up ?? r.up).normalize();
      side.crossVectors(up, event?.forward ?? r.forward).normalize();
      front.crossVectors(side, up).normalize();
      const outside = r.locomotion.tag === 'corner_lean' && r.locomotion.side === sign;
      const width = sign * (0.11 + (outside ? Math.abs(r.leanAngle) * 0.12 : 0));
      if (event) {
        mark.copy(event.contact);
      } else if (r.treadGoal) {
        const { lane, landing } = stairPath(frame, length, Math.max(t, 0));
        mark.copy(treadPoint(lane, landing, r.d - width));
        stairs = landing.surface === 'stairs';
      } else {
        mark
          .copy(r.worldPos)
          .addScaledVector(front, (lead(length) - Math.max(t, 0) * length) * track.metric.scale)
          .addScaledVector(side, width);
      }
      mark.y = (floorContact(track.floor, mark)?.height ?? mark.y) + DECK_LIFT;
      const tip = stairs && toeSupport(track.floor, mark, front, scratch);
      // Preserve ankle pitch and the articulated toe. Rotate just the road
      // plane to the planted tread, including bank and stair transitions.
      root.getWorldQuaternion(q).invert().multiply(rot);
      scratch.set(0, 0, 1).applyQuaternion(q);
      const pitch = Math.atan2(-scratch.y, scratch.z);
      surface.setFromRotationMatrix(basis.makeBasis(side, up, front));
      if (toe && !tip) surface.multiply(q);
      else surface.multiply(q.setFromAxisAngle(ax, tip ? Math.max(0.24, pitch) : pitch));
      rot.slerp(surface, pressure);
      if (firstPush && !planted) {
        mark.addScaledVector(up, gap * (0.2 + 0.86 * gap));
      } else if (arc && event && !stairs && !r.treadGoal && !planted) {
        const exit = arc(gap);
        mark.addScaledVector(front, exit.forward).addScaledVector(up, exit.lift);
      } else if (!planted) {
        // Sweep into the known pad and release it. Let the remainder of the
        // flight follow its own authored ankle path unchanged.
        mark.addScaledVector(front, t < 0 ? Math.min(0.102, gap * length * 0.62) : -gap * 2.3);
        mark.addScaledVector(up, gap * (t < 0 ? 1.93 : 2.47));
      }
      pivot.copy(tip ? sole.end(rot, flex) : sole.pivot(rot, flex));
      if (roll && !tip) {
        // Change the pressure point along this shoe's own tread. The
        // new pivot already lies one span ahead of the original mark.
        scratch
          .copy(sole.end(rot, flex))
          .addScaledVector(front, -sole.span.z)
          .addScaledVector(side, -sole.span.x);
        pivot.lerp(scratch, roll);
      }
      mark.sub(pivot);
      aim.lerp(mark, pressure);
      if (firstPush && !planted) {
        // Let the hip carry the free ankle forward on the M02 path
        // instead of stretching the knee back to the obsolete stamp.
        const height = aim.y;
        aim.lerp(ankle, smoothstep(t, end, liftOff));
        aim.y = height;
      }
    }
    if (planted || ankle.y - r.worldPos.y < (stairs ? 0.51 : 0.31)) {
      const clearance = sole.clearance(track.floor, aim, rot, flex, r.worldPos.y, stairs);
      if (Number.isFinite(clearance))
        aim.y += planted ? 0.0012 - clearance : Math.max(0, 0.001 - clearance);
    }
    if (pressure > 0 || ankle.distanceToSquared(aim) > 1e-12) leg.place(aim, rot, pressure);
  };
}

export function ground(root: THREE.Group, shoes: Rack, rig: LegRig = 'split', arc?: ReleaseArc) {
  const pelvis = bone(root, 'Pelvis');
  const left = solveFoot(root, shoes, 'L', rig, arc),
    right = solveFoot(root, shoes, 'R', rig, arc);
  return (frame: AthleteFrame) => {
    root.position.y = DECK_LIFT;
    if (frame.cue === 'grid' || frame.cue === 'idle' || frame.mode === 'airborne') return;
    const { runner: r, track } = frame;
    const { strideLen } = fieldStride(frame.speed, r.style, track.metric);
    if (r.treadGoal) transfer(frame, strideLen, pelvis);
    const mark = coastStep(track, r, frame.phase, strideLen) ?? r.lastContact;
    if (mark?.foot === 'right') {
      right(frame, strideLen, mark);
      left(frame, strideLen, mark);
    } else {
      left(frame, strideLen, mark);
      right(frame, strideLen, mark);
    }
  };
}
