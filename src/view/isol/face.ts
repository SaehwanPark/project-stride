import * as THREE from 'three';
import type { AthleteFrame } from '../athlete-cue';
import type { Performance } from './performance';
import { joint, panel } from './slot';

const { smoothstep } = THREE.MathUtils;

function faceKeys(root: THREE.Group, name: string) {
  const obj = panel(root, name);
  const keys = obj.morphTargetDictionary,
    values = obj.morphTargetInfluences;
  if (!keys || !values) throw new Error('Missing expression keys ' + name);
  return {
    add(label: string, value: number) {
      const index = keys[label];
      if (index !== undefined) values[index] = (values[index] ?? 0) + value;
    },
    scale(amount: number) {
      for (let i = 0; i < values.length; i++) values[i] = amount * (values[i] ?? 0);
    },
  };
}

function close(t: number, centre: number) {
  return (
    smoothstep(t, centre - 0.066, centre - 0.012) *
    (1 - smoothstep(t, centre + 0.009, centre + 0.094))
  );
}

// Repeat only the eyelid timing in the long cycles. The two winks and
// both arms of the celebration already have their own authored beats.
export function face(root: THREE.Group) {
  const eyes = faceKeys(root, 'Gaze');
  const mouth = [faceKeys(root, 'Portrait'), faceKeys(root, 'Expression')];
  const rib = joint(root, 'Rib'),
    head = joint(root, 'Head');
  const hands = ['L', 'R'].map((side) => ({
    wrist: joint(root, 'Hand' + side),
    index: joint(root, 'Index0' + side),
    sign: side === 'L' ? 1 : -1,
  }));
  return (frame: AthleteFrame, pose: Performance) => {
    const run = pose.fade * (1 - pose.coast);
    if (!run) return;
    const { runner: r } = frame;
    const cycle = r.breathCount % 1;
    const effort = Math.max(pose.tired, pose.release, pose.last, pose.gait.fullSprint * 0.76);
    const exhale = smoothstep(cycle, 0, 0.17) * (1 - smoothstep(cycle, 0.21, 0.63));
    const rest = 1 - smoothstep(Math.abs(cycle - 0.78), 0.026, 0.21);
    const power = run * (1 - Math.abs(pose.pass));
    const free = power * (1 - 0.68 * pose.corner) * (1 - pose.tired) * (1 - 0.72 * pose.release);
    const { eyes: lead, chin, reply, stand } = pose.attention;
    const answer = free * Math.abs(reply);
    const relief = Math.min(answer, free * pose.attention.relief);
    const contest = answer - relief;
    const lift = free * Math.abs(stand);
    const amplitude = (0.17 + effort * 0.42) * (frame.finishDrive ? 1.24 : 1);
    const open = amplitude * exhale * power;
    const shut = rest * power * 0.45;
    for (const shape of mouth) {
      shape.scale(1 - open - shut);
      shape.add('BreathHalf', open * (1 - effort));
      shape.add('Breath', open * effort);
      shape.add('Focus', shut * (1 - pose.tired));
      shape.add('BreathHalf', shut * pose.tired);
      // Draw breath through a tense mouth while still alongside.
      const strain = contest * 0.84;
      const smile = relief * 0.83 + lift * 0.55;
      shape.scale(1 - strain - smile);
      shape.add('Focus', strain * (0.27 - 0.2 * exhale));
      shape.add('Breath', strain * (0.32 + 0.2 * exhale));
      shape.add('Uneasy', strain * 0.41);
      shape.add('Smile', smile * (0.73 - 0.46 * exhale));
      shape.add('OpenHalf', smile * (0.27 + 0.46 * exhale));
    }
    const dip = (0.012 + 0.024 * effort) * power;
    head.rotateX(dip * (exhale - 0.21) - 0.124 * contest - 0.051 * relief - 0.061 * lift);
    // The chest is already turning toward the other lane. Bring the
    // head back to the track before the last arm stroke has finished.
    const pursuit = pose.attention.contest;
    head.rotateY(-free * (0.282 * chin + 0.105 * stand - 0.043 * pursuit));
    head.rotateZ(free * (0.065 * chin + 0.028 * stand));
    rib.rotateX(0.57 * dip * (exhale - rest) - 0.024 * lift + 0.051 * contest + 0.036 * relief);
    rib.rotateY(-free * (0.033 * reply + 0.026 * stand));
    const swing = Math.sin(frame.phase * 2 * Math.PI);
    for (const { wrist, index, sign } of hands) {
      const forward = 0.5 + 0.5 * sign * swing;
      const openHand = forward * (answer + 0.71 * lift + 0.56 * pose.tired * power * exhale);
      wrist.rotateX(-0.076 * openHand);
      index.rotateZ(0.184 * sign * openHand);
    }

    const weary = pose.tired * power;
    const delight = relief * 0.73 + lift * 0.57;
    const pressure = contest * 0.8;
    eyes.scale(1 - pressure - delight - 0.37 * weary);
    eyes.add('LidFocus', pressure * 0.77);
    eyes.add('LidUneasy', pressure * 0.23);
    eyes.add('LidSmile', delight);
    eyes.add('LidBreath', 0.37 * weary * exhale);
    eyes.add('LidBreathHalf', 0.37 * weary * (1 - exhale));
    eyes.add('Down', 0.23 * weary * exhale);
    eyes.add('Horizon', 0.28 * lift);
    const glance = free * (lead * 0.91 + stand * 0.62);
    eyes.add(glance > 0 ? 'GlanceR' : 'GlanceL', Math.abs(glance));

    const time = frame.time % 7.62;
    const blink = Math.max(close(time, 1.96), close(time, 4.58), close(time, 6.88)) * power;
    eyes.scale(Math.max(0, 1 - 2 * blink));
    eyes.add('BlinkHalf', 2 * Math.min(blink, 1 - blink));
    eyes.add('Blink', Math.max(0, 2 * blink - 1));
    const target = r.aero;
    if (target.tag === 'drafting') {
      const rival = frame.field.find((peer) => peer.id === target.targetId);
      const side = (rival?.d ?? r.d) - r.d;
      const ahead = Math.max(1, (rival?.s ?? r.s) - r.s);
      eyes.add(
        side > 0 ? 'GlanceR' : 'GlanceL',
        Math.min(0.38, (Math.abs(side) * 0.42) / ahead) *
          Math.max(0, 1 - 2 * blink) *
          (1 - Math.min(1, Math.abs(glance) + Math.abs(chin) + answer)) *
          (frame.track.metric.kind === 'metre' ? 1 - Math.abs(pursuit) : 1) *
          power,
      );
    }
  };
}
