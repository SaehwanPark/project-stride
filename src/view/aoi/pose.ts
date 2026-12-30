import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { launchSeconds, type AthleteFrame } from '../athlete-cue';
import { bone } from '../rival/bind';
import { racePace } from '../rival/pace';
import { actions, type Take } from './slot';
import type { Intent } from './intent';

const { clamp, smoothstep } = THREE.MathUtils;

export function performance(root: THREE.Group, clips: GLTF['animations']) {
  const mixer = new THREE.AnimationMixer(root);
  const bank = new Map<Take, THREE.AnimationAction>();
  for (const name of actions) {
    const clip = THREE.AnimationClip.findByName(clips, name);
    if (!clip) throw new Error('Missing M02 take ' + name);
    const action = mixer.clipAction(clip).play();
    action.paused = true;
    bank.set(name, action);
  }
  const set = (name: Take, weight: number, seconds: number) => {
    const a = bank.get(name)!;
    a.weight = weight;
    a.time = seconds;
  };
  // A paused mixer skips unchanged tracks. Strip only the procedural
  // offsets before re-sampling, including on a paused replay or a cut.
  const pelvis = bone(root, 'Pelvis'),
    position = pelvis.position.clone();
  const neck = bone(root, 'Neck');
  const adjusted = [
    neck,
    ...['L', 'R'].flatMap((side) =>
      ['Thigh', 'Shin', 'Foot', 'Toe'].map((k) => bone(root, k + side)),
    ),
  ].map((joint) => ({ joint, raw: joint.quaternion.clone() }));
  return {
    dispose() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
    pose(frame: AthleteFrame, load: Intent) {
      const { phase, time, lean } = frame;
      const { gait, cycle, start, grid, running } = racePace(frame);
      const run = running * (1 - load.settle);
      // Signal at .70 s, first right strike at 1.12 s. Each cyclic
      // action has its own measured toe-off within the same race step.
      const launch =
        phase < 0.5 ? 0.7 + 0.42 * Math.sqrt(2 * phase) : 1.12 + 0.56 * (cycle(0.158 / 0.56) - 0.5);
      set('Passage', start + grid, grid ? 0.7 * clamp(time / launchSeconds, 0, 1) : launch);
      const brake = run * Math.max(load.braking, load.tired * 0.55);
      const bend = (run - brake) * smoothstep(Math.abs(lean), 0.04, 0.32);
      const free = run - brake - bend;
      const sprint = free * gait.fullSprint;
      set('Race', sprint, (cycle((0.085 * 60) / 25) * 25) / 60);
      set('Drive', free - sprint, (cycle((0.102 * 60) / 27) * 27) / 60);
      set('Brake', brake, (cycle((0.106 * 60) / 27) * 27) / 60);
      const cornerTime = (cycle((0.1035 * 60) / 27) * 27) / 60;
      set('CornerL', lean > 0 ? bend : 0, cornerTime);
      set('CornerR', lean < 0 ? bend : 0, cornerTime);
      pelvis.position.copy(position);
      for (const { joint, raw } of adjusted) joint.quaternion.copy(raw);
      mixer.update(0);
      position.copy(pelvis.position);
      for (const { joint, raw } of adjusted) raw.copy(joint.quaternion);
      neck.rotateY(0.12 * load.pass.side * load.pass.eyes);
      return run;
    },
  };
}
