import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { fieldStride } from '@sim/isol-stride';
import { launchSeconds, type AthleteFrame } from '../athlete-cue';
import { bone } from '../rival/bind';
import { actions, type Take } from './slot';
import type { Intent } from './intent';

const { smoothstep: s, clamp } = THREE.MathUtils;

// Resolve every pose from the race clock. The mixer caches unchanged tracks,
// so restore the previous unadjusted pose before applying a new sample.
export function performance(root: THREE.Group, clips: GLTF['animations']) {
  const mixer = new THREE.AnimationMixer(root);
  const rig: { joint: THREE.Bone; q: THREE.Quaternion }[] = [];
  root.traverse((joint) => {
    if (joint instanceof THREE.Bone) rig.push({ joint, q: joint.quaternion.clone() });
  });
  const pelvis = bone(root, 'Pelvis');
  const place = pelvis.position.clone();
  const bank = new Map<Take, THREE.AnimationAction>();
  for (const name of actions) {
    const clip = THREE.AnimationClip.findByName(clips, name);
    if (!clip) throw new Error('Aoi action ' + name);
    const action = mixer.clipAction(clip).play();
    action.paused = true;
    bank.set(name, action);
  }
  const rotate = (name: string) => {
    const part = bone(root, name);
    const bind = part.getWorldQuaternion(new THREE.Quaternion());
    const axes = bind.clone().invert();
    const delta = bind.clone(),
      turn = new THREE.Euler();
    return (tilt: number, yaw: number, roll: number) => {
      delta.setFromEuler(turn.set(tilt, yaw, roll, 'YZX'));
      part.quaternion.multiply(delta.premultiply(axes).multiply(bind));
    };
  };
  const torso = rotate('Rib'),
    neck = rotate('Neck');
  const set = (name: Take, weight: number, time: number) => {
    const channel = bank.get(name)!;
    channel.weight = weight;
    channel.time = clamp(time, 0, 1) * channel.getClip().duration;
  };

  return {
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
    pose(frame: AthleteFrame, load: Intent) {
      const { runner: r, phase, speed, cue, time, track } = frame;
      const gait = fieldStride(speed, r.style, track.metric);
      const step = phase % 0.5;
      const hold = r.lastContact?.stance ?? Math.min(0.16, 0.84 / gait.strideLen);
      const offset =
        step < hold ? (0.16 * step) / hold : 0.16 + (0.34 * (step - hold)) / (0.5 - hold);
      const cycle = phase - step + offset;
      const released =
        cue === 'launch' ? s(phase, 0.678, 0.84) : Number(cue === 'run' || cue === 'idle');
      const running = released * (1 - load.settle);
      const stop = running * load.braking;
      const free = running - stop;
      const fatigue = free * load.tired;
      const clear = free - fatigue;
      const guard = clear * load.pass.brace * Math.abs(load.pass.side);
      const force = (clear - guard) * load.kick;
      const cruising = clear - guard - force;
      set('Set', Number(cue === 'grid'), time / launchSeconds);
      set(
        'Break',
        cue === 'launch' ? 1 - released : 0,
        (phase < 0.5 ? 0.5 * Math.sqrt(phase * 2) : phase) / 0.84,
      );
      set('Recover', released * load.settle, (load.after / 1.8) % 1);
      set('Short', cruising * gait.jog, cycle);
      set('Tempo', cruising * gait.runDrive, cycle);
      set('Pitch', cruising * gait.fullSprint, cycle);
      set('Brake', stop, cycle);
      set('Winded', fatigue, cycle);
      set('InsideL', load.pass.side > 0 ? guard : 0, cycle);
      set('InsideR', load.pass.side < 0 ? guard : 0, cycle);
      set('Kick', force, cycle);
      for (const { joint, q } of rig) joint.quaternion.copy(q);
      pelvis.position.copy(place);
      mixer.update(0);
      for (const { joint, q } of rig) q.copy(joint.quaternion);
      place.copy(pelvis.position);
      const lean = clamp(frame.lean, -0.46, 0.46) * running;
      const slide = clamp(r.lateralVel * 0.011, -0.046, 0.046) * running;
      pelvis.position.x -= 0.091 * lean + slide;
      pelvis.position.y -= 0.058 * Math.abs(lean);
      torso(0.064 * load.shade * running, -0.32 * lean, 0.81 * lean + slide);
      neck(-0.044 * load.shade * running, -0.27 * lean, -0.34 * lean);
      return running;
    },
  };
}
