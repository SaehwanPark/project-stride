import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { fieldStride } from '@sim/isol-stride';
import { launchSeconds, type AthleteFrame } from '../athlete-cue';
import { bone } from '../rival/bind';
import { channels, pivot } from '../rival/channels';
import type { Rhythm } from './rhythm';
import { takes } from './slot';

const { smoothstep: s } = THREE.MathUtils;

export function stride(glb: GLTF) {
  const motion = channels(glb, takes);
  const { set } = motion;
  const pelvis = bone(glb.scene, 'Pelvis');
  const chest = pivot(glb.scene, 'Rib'),
    neck = pivot(glb.scene, 'Neck');
  const left = pivot(glb.scene, 'ShoulderL'),
    right = pivot(glb.scene, 'ShoulderR');
  const stream: Array<{ joint: THREE.Bone; rest: THREE.Quaternion }> = [];
  glb.scene.traverse((joint) => {
    if (joint instanceof THREE.Bone && /^WispFan.*[12]$/.test(joint.name))
      stream.push({ joint, rest: joint.quaternion.clone() });
  });

  return {
    release: motion.release,
    sample(frame: AthleteFrame, beat: Rhythm) {
      const { phase, time, runner, track, cue, speed } = frame;
      const { running, given, lean, look } = beat;
      const gait = fieldStride(speed, runner.style, track.metric);
      const contact = runner.lastContact?.stance ?? Math.min(0.16, 0.84 / gait.strideLen);
      const half = phase % 0.5;
      // Load the forefoot on the real half-step. The longer jogging roll
      // still has time to unfold after the last anchored sample.
      const cycle = (roll: number) =>
        phase -
        half +
        (half < contact
          ? (roll * half) / contact
          : roll + ((0.5 - roll) * (half - contact)) / (0.5 - contact));
      const catchUp = cycle(0.161);
      const first = phase < 0.5 ? Math.sqrt(phase * 0.5) : phase;
      set('Watch', Number(cue === 'grid'), time / launchSeconds);
      set('First', cue === 'launch' ? 1 - given : 0, first / 0.84);
      set('Idle', given * beat.rest, (time / 3.4) % 1);
      set('Crest', running * beat.flight, beat.crest);
      const road = running * (1 - beat.flight);
      set('Release', road * beat.gather, cycle(0.214));
      set('Brake', road * (beat.easeOff - beat.gather), cycle(0.184));
      const active = road * (1 - beat.easeOff);
      set('Spend', active * beat.spent, cycle(0.18));
      const ready = active * (1 - beat.spent);
      const curve = beat.bank * (1 - gait.jog) * 0.84;
      set(lean > 0 ? 'ArcR' : 'ArcL', ready * curve, catchUp);
      set('Surge', ready * (1 - curve) * beat.drive, cycle(0.157));
      const pace = ready * (1 - curve) * (1 - beat.drive);
      set('Jog', pace * gait.jog, cycle(0.226));
      set('Cruise', pace * gait.runDrive, cycle(0.183));
      set('Balance', pace * gait.fullSprint, catchUp);
      motion.apply();

      const near = look.close * look.side;
      const shift = THREE.MathUtils.clamp(runner.lateralVel * 0.014, -0.044, 0.044);
      const carry = running * (1 - 0.72 * curve);
      pelvis.position.x -= (0.117 * lean + shift + near * 0.027) * carry;
      pelvis.position.y -= Math.abs(lean) * 0.052 * carry;
      chest(
        0.053 * beat.covered * running,
        -0.18 * lean * carry,
        (0.77 * lean + 0.091 * near) * carry,
      );
      neck(
        -0.028 * beat.covered * running,
        0.109 * look.weight * look.side - 0.22 * lean * running,
        -0.32 * lean * running,
      );
      left(0.09 * Math.max(0, near), -0.14 * Math.max(0, near), 0);
      right(-0.09 * Math.min(0, near), -0.14 * Math.min(0, near), 0);
      const calm = (0.11 + 0.34 * beat.covered) * running * (1 - s(beat.air, 0.43, 0.94));
      for (const { joint, rest } of stream) joint.quaternion.slerp(rest, calm);
    },
  };
}
