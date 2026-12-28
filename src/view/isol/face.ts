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
  const nod = new THREE.Quaternion();
  const axis = new THREE.Vector3(1, 0, 0);
  return (frame: AthleteFrame, pose: Performance) => {
    const run = pose.fade * (1 - pose.coast);
    if (!run) return;
    const { runner: r } = frame;
    const cycle = r.breathCount % 1;
    const effort = Math.max(pose.tired, pose.release, pose.last, pose.gait.fullSprint * 0.76);
    const exhale = smoothstep(cycle, 0, 0.17) * (1 - smoothstep(cycle, 0.21, 0.63));
    const rest = 1 - smoothstep(Math.abs(cycle - 0.78), 0.026, 0.21);
    const power = run * (1 - Math.abs(pose.pass));
    const amplitude = (0.17 + effort * 0.42) * (frame.finishDrive ? 1.24 : 1);
    const open = amplitude * exhale * power;
    const shut = rest * power * 0.45;
    for (const shape of mouth) {
      shape.scale(1 - open - shut);
      shape.add('BreathHalf', open * (1 - effort));
      shape.add('Breath', open * effort);
      shape.add('Focus', shut);
    }
    const dip = (0.012 + 0.024 * effort) * power;
    head.quaternion.multiply(nod.setFromAxisAngle(axis, dip * (exhale - 0.21)));
    rib.quaternion.multiply(nod.setFromAxisAngle(axis, 0.57 * dip * (exhale - rest)));

    const time = frame.time % 7.62;
    const blink = Math.max(close(time, 1.96), close(time, 4.58), close(time, 6.88)) * power;
    eyes.scale(Math.max(0, 1 - 2 * blink));
    eyes.add('BlinkHalf', 2 * Math.min(blink, 1 - blink));
    eyes.add('Blink', Math.max(0, 2 * blink - 1));
    const target = r.aero;
    if (target.tag === 'drafting') {
      const rival = frame.field.find((peer) => peer.id === target.targetId);
      const side = (rival?.d ?? r.d) - r.d;
      eyes.add(
        side > 0 ? 'GlanceR' : 'GlanceL',
        Math.min(0.38, Math.abs(side) * 0.42) * Math.max(0, 1 - 2 * blink) * power,
      );
    }
  };
}
