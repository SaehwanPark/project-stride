import * as THREE from 'three';
import { DECK_LIFT, treadPoint } from '@sim/tread';
import { lead } from '@sim/physics/foot-placement';
import type { AthleteFrame } from '../athlete-cue';
import { rubberRack } from '../athlete-sole';
import { stairPath, toeSupport } from '../athlete-stairs';
import { coastStep, type Support } from '../run-out';
import { joint } from './slot';
import { leg } from './leg';

type Shoes = ReadonlyMap<string, THREE.SkinnedMesh>;
const { smoothstep, clamp } = THREE.MathUtils;

function sole(root: THREE.Group, shoes: Shoes, side: 'L' | 'R') {
  const chain = leg(root, side, joint(root, 'Pelvis'));
  const rubber = rubberRack(shoes, chain, side);
  const left = side === 'L';
  const sign = left ? 1 : -1;
  const actual = new THREE.Vector3(),
    goal = actual.clone(),
    normal = actual.clone();
  const forward = actual.clone(),
    lateral = actual.clone(),
    centre = actual.clone(),
    temp = actual.clone();
  const rotation = new THREE.Quaternion(),
    rootRotation = rotation.clone(),
    correction = rotation.clone();
  const turn = rotation.clone(),
    plane = new THREE.Matrix4();
  const xAxis = new THREE.Vector3(1, 0, 0);

  return (frame: AthleteFrame, length: number, step?: Support, rise = 0) => {
    const { cue, phase, runner: r, track } = frame;
    const shoe = rubber(r.shoeId);
    const t = ((phase + (left ? 0.25 : 0.75)) % 1) - 0.25;
    const event = step?.foot === (left ? 'left' : 'right') && t >= 0 ? step : undefined;
    const end = event?.stance ?? Math.min(0.16, 0.84 / length);
    const still = cue === 'idle' || cue === 'grid';
    const start = cue === 'launch' && !left && phase < 0.0128;
    const planted = !still && !!event && t < end;
    const gap = Math.max(0, -t, t - end);
    const approach = still || start ? 0 : 1 - smoothstep(gap, 0, t < 0 ? 0.064 : 0.073);
    const stairs =
      r.treadGoal !== undefined || event?.surface === 'stairs' || r.surface === 'stairs';

    chain.foot.bone.getWorldPosition(actual);
    chain.foot.bone.getWorldQuaternion(rotation);
    const flex = chain.toe.bone.quaternion;
    goal.copy(actual);
    // Both feet stay where Start planted them as the knees straighten.
    if (rise) goal.addScaledVector(temp.copy(r.up), -rise);
    if (approach > 0) {
      // Project the animated ankle onto the slope without replacing
      // the key's toe pitch or the slight outward turn of the foot.
      normal.copy(event?.up ?? r.up).normalize();
      lateral.crossVectors(normal, event?.forward ?? r.forward).normalize();
      forward.crossVectors(lateral, normal).normalize();
      root.getWorldQuaternion(rootRotation);
      correction
        .setFromRotationMatrix(plane.makeBasis(lateral, normal, forward))
        .multiply(rootRotation.invert());
      rotation.premultiply(turn.identity().slerp(correction, approach));

      const brace = r.locomotion.tag === 'corner_lean' && r.locomotion.side === sign;
      const width = 0.11 + (brace ? 0.12 * Math.abs(r.leanAngle) : 0);
      if (event) centre.copy(event.contact);
      else if (stairs) {
        const { lane, landing } = stairPath(frame, length, t);
        centre.copy(treadPoint(lane, landing, r.d - sign * width));
      } else {
        centre
          .copy(r.worldPos)
          .addScaledVector(forward, lead(length) - t * length)
          .addScaledVector(lateral, width * sign);
      }
      const tip = stairs && toeSupport(track.floor, centre, forward, temp);
      if (tip) {
        const pitch = Math.asin(
          clamp(-temp.set(0, 0, 1).applyQuaternion(rotation).dot(normal), -1, 1),
        );
        rotation.multiply(turn.setFromAxisAngle(xAxis, approach * Math.max(0, 0.27 - pitch)));
      }
      const pad = tip ? shoe.end(rotation, flex) : shoe.pivot(rotation, flex);
      // Keep the forefoot on a single event through roll. On either
      // side of that event only blend the tangential part of the reach.
      temp.copy(centre).sub(pad).sub(actual);
      temp.addScaledVector(normal, -temp.dot(normal));
      goal.addScaledVector(temp, approach);
    }
    if (goal.y - r.worldPos.y > 0.54 && !planted) return;
    const loaded = planted || still || start;
    const level = event?.contact.y ?? r.worldPos.y;
    const clearance = shoe.clearance(track.floor, goal, rotation, flex, level, stairs);
    if (Number.isFinite(clearance)) {
      const lift = 0.0012 - clearance;
      // Preserve the flight arc, even over a descending flight of stairs.
      goal.y += loaded ? lift : Math.max(0, lift);
    } else if (planted) {
      goal.y = centre.y + DECK_LIFT + 0.0012 - shoe.pivot(rotation, flex).y;
    }
    if (loaded || approach || goal.distanceToSquared(actual) > 1e-12) {
      chain.place(goal, rotation, loaded);
    }
  };
}

export function contacts(root: THREE.Group, shoes: Shoes) {
  const pelvis = joint(root, 'Pelvis'),
    chest = joint(root, 'Rib'),
    head = joint(root, 'Head');
  const left = sole(root, shoes, 'L'),
    right = sole(root, shoes, 'R');
  return (frame: AthleteFrame, length: number) => {
    const { runner: r, phase } = frame;
    root.position.y = DECK_LIFT;
    if (frame.cue === 'grid') {
      // Inhale with the signal. The original Start take is crouched:
      // raise the hips within both legs' reach and let the sternum open
      // a fraction after the knees. The head keeps its forward sightline.
      const lift = smoothstep(frame.time, 0.66, 1.29) * (1 - smoothstep(frame.time, 1.77, 2.74));
      const open = smoothstep(frame.time, 0.79, 1.46) * (1 - smoothstep(frame.time, 1.84, 2.79));
      const rise = 0.045 * lift;
      pelvis.position.y += rise;
      chest.rotateX(-0.172 * open);
      head.rotateX(0.074 * open);
      left(frame, length, undefined, rise);
      right(frame, length, undefined, rise);
      return;
    }
    const step = coastStep(frame.track, r, phase, length) ?? r.lastContact;
    // Solve the loaded side before measuring the free side at its new hip.
    if (step?.foot === 'right') {
      right(frame, length, step);
      left(frame, length, step);
    } else {
      left(frame, length, step);
      right(frame, length, step);
    }
  };
}
