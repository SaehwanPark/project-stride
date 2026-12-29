import * as THREE from 'three';
import type { AthleteFrame } from '../athlete-cue';
import type { Performance } from './performance';
import { joint } from './slot';

const { smoothstep } = THREE.MathUtils;

// The contact key owns both legs. Acceleration lowers the belt as weight
// arrives, then carries it forward as the knee opens. A brake receives the
// same load behind the pad. The rib cage leads the hands, the head trails
// the change in pitch. Solve the tread only AFTER this change of balance.
export function transfer(root: THREE.Group) {
  const pelvis = joint(root, 'Pelvis');
  const chest = joint(root, 'Rib');
  const head = joint(root, 'Head');
  const turnArm = new THREE.Quaternion();
  const across = new THREE.Vector3(1, 0, 0);
  const hands = (['L', 'R'] as const).map((side) => ({
    left: side === 'L',
    collar: joint(root, 'Collar' + side),
    arm: joint(root, 'Upper' + side),
    thigh: joint(root, 'Thigh' + side),
    hand: joint(root, 'Hand' + side),
  }));
  return (frame: AthleteFrame, pose: Performance) => {
    const { fade, coast, support, release, last, tired } = pose;
    const phase = frame.phase % 0.5;
    const stance = phase / support;
    const catchFoot = smoothstep(stance, 0, 0.39) * (1 - smoothstep(stance, 0.39, 0.91));
    const send = smoothstep(stance, 0.34, 1) * (1 - smoothstep(phase, support, 0.5));
    const brake = pose.gait.braking * fade;
    const effort = fade * (1 - coast) * (1 - tired);
    const contest = Math.abs(pose.attention.contest) * (1 - 0.57 * pose.corner);
    const counter = (pose.attention.chase ?? 0) * effort * (1 - 0.57 * pose.corner);
    const answer = Math.abs(counter);
    const gather = pose.regain * tired * (frame.runner.strideLoad?.accelerate ?? 0);
    const drive = Math.max(
      effort * Math.max(release, 0.63 * last, pose.acceleration, 0.72 * contest),
      0.76 * gather * fade,
    );
    const push = drive * send;
    const load = catchFoot * (0.87 * drive + 0.6 * brake);
    const sink = pose.tuck * effort * catchFoot;
    pelvis.position.y += 0.004 * push - 0.016 * load - 0.009 * sink;
    pelvis.position.z += 0.015 * push - 0.009 * brake * catchFoot;
    const hinge = 0.033 * drive + 0.019 * sink - 0.017 * brake;
    const pitch = 0.076 * drive + 0.035 * load - 0.039 * push;
    pelvis.rotateX(hinge);
    chest.rotateX(pitch - hinge);
    head.rotateX(-0.74 * pitch + 0.019 * push);
    // A rival who gets ahead draws one deeper catch and a quicker knee
    // recovery. Leave the incoming foot alone and solve the tread last.
    const reach = answer * send;
    const receive = answer * catchFoot;
    const turn = 0.063 * counter * (catchFoot - 0.59 * send);
    pelvis.position.y -= 0.014 * receive;
    pelvis.position.z += 0.022 * reach - 0.009 * receive;
    pelvis.rotateY(-turn);
    chest.rotateY(turn * 1.36);
    head.rotateY(-turn * 0.36);
    for (const { left, collar, hand, arm, thigh } of hands) {
      const sign = left ? 1 : -1;
      const lead = Math.sin(2 * Math.PI * (frame.phase - 0.08)) * sign;
      collar.rotateY(-sign * (0.043 * drive * lead + 0.016 * sink));
      collar.rotateZ(sign * (0.024 * push - 0.019 * load));
      if (answer > 0) {
        const swing = (frame.phase + (left ? 0 : 0.5)) % 1;
        const lift = smoothstep(swing, 0.46, 0.67) * (1 - smoothstep(swing, 0.76, 0.91));
        thigh.rotateX(-0.072 * answer * lift);
        // Swing about the collar's transverse axis. The sleeve turns
        // about the humerus during the pull, so its own X can face in.
        const back = smoothstep(swing, 0.48, 0.68) * (1 - smoothstep(swing, 0.81, 0.96));
        // Start at the clavicle. As the elbow reaches shoulder height,
        // let the hand finish the swing without lifting the elbow again.
        collar.rotateY(sign * 0.136 * answer * back);
        // Leave a finger of space as the elbow passes the jacket.
        const beside = 1 - smoothstep(Math.abs(swing - 0.54), 0.024, 0.12);
        collar.rotateZ(sign * 0.071 * answer * beside);
        const arc = answer * (0.13 * Math.max(0, -lead) - 0.183 * back - 0.045 * Math.max(0, lead));
        arm.quaternion.premultiply(turnArm.setFromAxisAngle(across, arc));
      }
      // Let the palm reverse after the shoulder, even on a short burst.
      const trail = Math.sin(2 * Math.PI * (frame.phase - 0.146)) * sign;
      hand.rotateX(0.052 * (drive * trail - brake * (1 - coast)));
    }
    return { load: load + 0.57 * sink, push, brake };
  };
}

export type Transfer = ReturnType<ReturnType<typeof transfer>>;
