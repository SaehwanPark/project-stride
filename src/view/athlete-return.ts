import { MathUtils, Vector3, type Group } from 'three';
import { computeBlendedStrideMeta } from '@sim/constants';
import type { Body } from './athlete-body';
import type { AthleteFrame, AthleteModel } from './athlete-cue';

const { smoothstep, lerp } = MathUtils;

export type FingerReturn = (wrist: Vector3, grip: { curl: number; thumb: number }) => void;

// Use the same 72 divisions as the Blender sheet. The hand closes as the
// elbow turns forward, with the thumb trailing the fingers by three divisions.
const timedArm = (arm: Body['left'], d: number, long: boolean) => {
  const peak = long ? 57 : 50;
  let beat = 0;
  let strength = 0;
  const close = (t: number, tension: number, scale: number) => {
    const hold = smoothstep(t, -15, -1) * (1 - smoothstep(t, 11, 26));
    const target = lerp(long ? 0.43 : 0.64, 0.84, smoothstep(t, -3, 11));
    return lerp(tension, scale * target, 0.96 * strength * hold);
  };
  const fingers: FingerReturn = (_, grip) => {
    grip.curl = close(beat - 1, grip.curl, 1);
    grip.thumb = close(beat - 4, grip.thumb, 0.84);
  };
  const swing = (phase: number, weight: number) => {
    strength = weight;
    beat = ((phase * 72 - peak + 108) % 72) - 36;
    const back = weight * smoothstep(beat, -17, -1) * (1 - smoothstep(beat, 10, 23));
    const pull =
      weight *
      smoothstep(beat, -2, long ? 11 : 8) *
      (1 - smoothstep(beat, long ? 14 : 12, long ? 20 : 19));
    if (!back && !pull) return;
    if (long) {
      arm.upper(0, 0, d * 4 * pull);
      arm.lower(-5 * back - 24 * pull, 0, -d * (11 * back + 6 * pull));
      arm.hand(-10 * back - 34 * pull, d * 5 * back, -d * (17 * back + 7 * pull));
    } else {
      // Leave room outside the rising knee as Aoi folds the elbow early.
      arm.upper(0, 0, d * 5 * pull);
      arm.lower(-8 * back - 11 * pull, 0, -d * (10 * back - 2 * pull));
      arm.hand(-18 * back - 17 * pull, d * 5 * back, -d * (13 * back + 5 * pull));
    }
  };
  return { swing, fingers };
};

// Follow each remaining runner's own reach through the Drive/Sprint blend,
// including the change of shoulder position in a bank or ZONE.
const followingArm = (root: Group, arm: Body['left'], side: 'L' | 'R', d: number) => {
  const upper = root.getObjectByName('Arm' + side);
  const lower = root.getObjectByName('Forearm' + side);
  const hand = root.getObjectByName('Hand' + side);
  if (!upper || !lower || !hand) throw new Error('Missing arm joints ' + side);
  const shoulder = new Vector3(),
    elbow = new Vector3(),
    wrist = new Vector3();
  let strength = 0;
  const reach = () => {
    root.worldToLocal(upper.getWorldPosition(shoulder));
    root.worldToLocal(lower.getWorldPosition(elbow));
    return shoulder.z - elbow.z;
  };
  const swing = (_phase: number, weight: number) => {
    strength = weight;
    const drive = weight * smoothstep(reach(), 0, 0.18);
    if (!drive) return;
    root.worldToLocal(hand.getWorldPosition(wrist));
    const back = drive * smoothstep(shoulder.z - wrist.z, -0.085, 0.14);
    const width = smoothstep(d * (wrist.x - elbow.x), -0.04, 0.06);
    arm.lower(-6 * back, 0, -d * back * (7 + 13 * width));
  };
  const fingers: FingerReturn = (point, grip) => {
    // Read again after the hand has cleared the shorts.
    const load = 0.94 * strength * smoothstep(reach(), 0.01, 0.175);
    const fold = 0.3 * smoothstep(point.z - elbow.z, -0.105, 0.13);
    grip.curl = lerp(grip.curl, 0.19 + fold, load);
    grip.thumb = lerp(grip.thumb, 0.08 + fold, load);
  };
  return { swing, fingers };
};

export const createArmReturn = (root: Group, body: Body, model: AthleteModel) => {
  const bind = (arm: Body['left'], side: 'L' | 'R', d: number) =>
    model === 'Iseol' || model === 'Aoi'
      ? timedArm(arm, d, model === 'Iseol')
      : followingArm(root, arm, side, d);
  const left = bind(body.left, 'L', 1),
    right = bind(body.right, 'R', -1);
  const fingers = { left: left.fingers, right: right.fingers };
  return ({ cue, speed, phase, runner, reduced }: AthleteFrame) => {
    if (cue !== 'run') return;
    const weight =
      computeBlendedStrideMeta(speed, runner.style).fullSprint *
      (1 - smoothstep(runner.afterLineSec ?? 0, 0.06, 0.52)) *
      (reduced ? 0.4 : 1);
    if (!weight) return;
    body.start();
    left.swing(phase, weight);
    right.swing(phase + 0.5, weight);
    return fingers;
  };
};
