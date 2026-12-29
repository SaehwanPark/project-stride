import * as THREE from 'three';
import { trackToWorldPos } from '@sim/track-sampling';
import { DECK_LIFT, treadPoint } from '@sim/tread';
import { footprint, push, stepHeading, treadForward, type IsolStride } from '@sim/isol-stride';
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
    temp = actual.clone(),
    pivot = actual.clone();
  const rotation = new THREE.Quaternion(),
    rootRotation = rotation.clone(),
    correction = rotation.clone();
  const turn = rotation.clone(),
    plane = new THREE.Matrix4();
  const xAxis = new THREE.Vector3(1, 0, 0);

  return (frame: AthleteFrame, gait: IsolStride, step?: Support, rise = 0) => {
    const { cue, phase, runner: r, track } = frame;
    const shoe = rubber(r.shoeId);
    const t = ((phase + (left ? 0.25 : 0.75)) % 1) - 0.25;
    const event = step?.foot === (left ? 'left' : 'right') && t >= 0 ? step : undefined;
    const end = event?.stance ?? gait.stance;
    const still = cue === 'idle' || cue === 'grid';
    const cycles = r.stridePhase / (2 * Math.PI);
    const start = cue === 'launch' && !left && cycles < push.back;
    const planted = !still && !!event && t < end;
    const gap = Math.max(0, -t, t - end);
    // Outside support keep the authored recovery. Give the tangent a
    // short run-in/out measured in metres, so a faster step never drags
    // an ankle half a metre beyond its last reachable point.
    const measured = track.metric.kind === 'metre';
    const sweep = measured && t < 0 && !still && !start;
    const stairs =
      r.treadGoal !== undefined || event?.surface === 'stairs' || r.surface === 'stairs';
    // Let a sprint start unwinding before the 33 ms Race key. Keep the
    // stair target and the shorter recovery of an easy step intact.
    const sprint = sweep && !stairs ? gait.fullSprint : 0;
    const blend = sweep
      ? 0.076 + 0.034 * sprint
      : Math.min(t < 0 ? 0.048 : 0.033, 0.16 / gait.bodyStride);
    // Straight already brings the tread to rest. Pulling it to the eventual
    // footprint before impact would cancel the authored horizontal deceleration.
    const freeSweep = frame.flyingStraight && t < 0;
    const approach =
      still || start || freeSweep ? 0 : 1 - smoothstep(gap, 0.047 * sprint, blend + 0.017 * sprint);

    chain.foot.bone.getWorldPosition(actual);
    chain.foot.bone.getWorldQuaternion(rotation);
    const flex = chain.toe.bone.quaternion;
    goal.copy(actual);
    // Both feet stay where Start planted them as the knees straighten.
    if (rise) goal.addScaledVector(temp.copy(r.up), -rise);
    if (approach > 0) {
      // Project the animated ankle onto the slope without replacing
      // the key's toe pitch or the slight outward turn of the foot.
      const direction = stepHeading(r.speed, r.lateralVel, r.stridePhase, track.metric);
      const brace = r.locomotion.tag === 'corner_lean' && r.locomotion.side === sign;
      const width = gait.width + (brace ? 0.12 * Math.abs(r.leanAngle) : 0);
      const q = Math.min(1, -t / blend);
      // Integrated closing speed. At full effort the foot starts to
      // retract over ~48 ms, matching body speed relative to the hips
      // at contact. Project that reach onto the bank along its curve.
      const residual = sweep
        ? gait.bodyStride *
          blend *
          THREE.MathUtils.lerp(
            q - 2 * q ** 3 + 2 * q ** 4 - 0.6 * q ** 5,
            (1 - (1 - q) ** 4) / 4,
            sprint,
          )
        : (-t * gait.bodyStride) / (measured ? 1 : direction.cos);
      const mark =
        sweep && !stairs && !r.runOut
          ? footprint(gait.lead + residual, -sign * width, direction)
          : undefined;
      const road =
        mark && r.s + mark.advance <= track.totalLength
          ? stairPath(frame, gait.strideLen, 0, mark.advance).landing
          : undefined;
      normal.copy(event?.up ?? road?.up ?? r.up).normalize();
      const heading = event?.forward ?? treadForward(road ?? r, direction);
      lateral.crossVectors(normal, heading).normalize();
      forward.crossVectors(lateral, normal).normalize();
      root.getWorldQuaternion(rootRotation);
      correction
        .setFromRotationMatrix(plane.makeBasis(lateral, normal, forward))
        .multiply(rootRotation.invert());
      rotation.premultiply(turn.identity().slerp(correction, approach));

      if (event) centre.copy(event.contact);
      else if (mark && road) {
        const rail = road.width / 2 - 0.045;
        centre.copy(trackToWorldPos(road, clamp(r.d + mark.across, -rail, rail)));
      } else if (stairs) {
        const mark = footprint(gait.lead, -sign * width, direction, t * gait.strideLen);
        const { lane, landing } = stairPath(frame, gait.strideLen, 0, mark.advance);
        centre.copy(treadPoint(lane, landing, r.d + mark.across));
      } else {
        centre
          .copy(r.worldPos)
          .addScaledVector(forward, gait.lead + residual)
          .addScaledVector(lateral, width * sign);
      }
      const tip = stairs && toeSupport(track.floor, centre, forward, temp);
      if (tip) {
        const pitch = Math.asin(
          clamp(-temp.set(0, 0, 1).applyQuaternion(rotation).dot(normal), -1, 1),
        );
        rotation.multiply(turn.setFromAxisAngle(xAxis, approach * Math.max(0, 0.27 - pitch)));
      }
      pivot.copy(tip ? shoe.end(rotation, flex) : shoe.pivot(rotation, flex));
      // As in the source, support passes from the flex line to the toe.
      // Use the actual tread span, not a second world-space footprint.
      if (!tip && t > 0.7 * end) {
        const roll = smoothstep(t / end, 0.7, 0.83);
        temp.copy(shoe.end(rotation, flex)).sub(pivot);
        const span =
          (frame.treadTransfer ?? frame.flyingStraight)?.[left ? 'left' : 'right'] ?? shoe.span;
        temp.addScaledVector(forward, -span.z).addScaledVector(lateral, -span.x);
        pivot.addScaledVector(temp, roll);
      }
      temp.copy(centre).sub(pivot).sub(actual);
      temp.addScaledVector(normal, -temp.dot(normal));
      goal.addScaledVector(temp, approach);
    }
    if (goal.y - r.worldPos.y > 0.54 && !planted) return;
    const loaded = planted || still || start;
    const level = stairs ? r.worldPos.y : event ? centre.y : r.worldPos.y;
    const clearance = shoe.clearance(track.floor, goal, rotation, flex, level, stairs);
    if (Number.isFinite(clearance)) {
      const lift = 0.0012 - clearance;
      // On a bank the authored ankle can be above a loaded toe by a few
      // centimetres. Fade that error across release. Switching it off in
      // one tick skips the first part of the heel's recovery.
      const takeoff = measured && event ? approach : 0;
      const landing = sweep && !stairs ? 1 - smoothstep(-t, 0, 0.018) : 0;
      const weight = loaded ? 1 : Math.max(takeoff, landing);
      // Follow the downhill arc of the actual tread for the last tenth
      // of the cycle. Ease the last millimetres instead of cancelling the
      // remaining bank clearance during a single interpolated frame.
      const q = clamp(-t / 0.1, 0, 1);
      const press = sprint * (1 - smoothstep(q, 0.53, 1));
      const arc = (0.16 * q * q) / (q + 0.052);
      goal.y += Math.max(lift, weight * lift + press * ((1 - weight) * lift + arc));
    } else if (planted) {
      goal.y = centre.y + DECK_LIFT + 0.0012 - shoe.pivot(rotation, flex).y;
    }
    if (loaded || approach || goal.distanceToSquared(actual) > 1e-12) {
      chain.place(goal, rotation, loaded ? 1 : approach);
    }
  };
}

export function contacts(root: THREE.Group, shoes: Shoes) {
  const pelvis = joint(root, 'Pelvis'),
    chest = joint(root, 'Rib'),
    head = joint(root, 'Head');
  const left = sole(root, shoes, 'L'),
    right = sole(root, shoes, 'R');
  return (frame: AthleteFrame, gait: IsolStride) => {
    const { runner: r, phase } = frame;
    // Local +X is the runner's left. Steer the entire body, including the
    // free knee and reaching hand, before evaluating the support chain.
    const turn = stepHeading(r.speed, r.lateralVel, r.stridePhase, frame.track.metric);
    root.rotation.y = -Math.atan2(turn.sin, turn.cos);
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
      left(frame, gait, undefined, rise);
      right(frame, gait, undefined, rise);
      return;
    }
    const step = coastStep(frame.track, r, phase, gait.strideLen) ?? r.lastContact;
    // Solve the loaded side before measuring the free side at its new hip.
    if (step?.foot === 'right') {
      right(frame, gait, step);
      left(frame, gait, step);
    } else {
      left(frame, gait, step);
      right(frame, gait, step);
    }
  };
}
