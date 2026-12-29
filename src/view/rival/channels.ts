import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { bone, panel } from './bind';

const { clamp } = THREE.MathUtils;

// Replays and camera cuts can request any instant. Restore the mixer output
// before the next read, since unchanged properties are not always rewritten.
export function channels<T extends string>(glb: GLTF, names: readonly T[]) {
  const { scene: root, animations } = glb;
  const mixer = new THREE.AnimationMixer(root);
  const pelvis = bone(root, 'Pelvis');
  const position = pelvis.position.clone();
  const cache: Array<{ joint: THREE.Bone; local: THREE.Quaternion }> = [];
  root.traverse((joint) => {
    if (joint instanceof THREE.Bone) cache.push({ joint, local: joint.quaternion.clone() });
  });
  const cues = new Map<T, THREE.AnimationAction>();
  for (const name of names) {
    const clip = THREE.AnimationClip.findByName(animations, name);
    if (!clip) throw new Error('Missing performance ' + name);
    const action = mixer.clipAction(clip).play();
    action.paused = true;
    action.weight = 0;
    cues.set(name, action);
  }
  return {
    set(key: T, weight: number, time: number) {
      const cue = cues.get(key)!;
      cue.weight = weight;
      cue.time = clamp(time, 0, 1) * cue.getClip().duration;
    },
    apply() {
      pelvis.position.copy(position);
      for (const { joint, local } of cache) joint.quaternion.copy(local);
      mixer.update(0);
      position.copy(pelvis.position);
      for (const { joint, local } of cache) local.copy(joint.quaternion);
      for (const cue of cues.values()) cue.weight = 0;
    },
    release() {
      mixer.stopAllAction();
      mixer.uncacheRoot(root);
    },
  };
}

// Apply a correction in the athlete's rest axes, independent of the local bone roll.
export function pivot(root: THREE.Group, name: string) {
  const joint = bone(root, name);
  const rest = joint.getWorldQuaternion(new THREE.Quaternion());
  const inverse = rest.clone().invert();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, 'YZX');
  return (pitch: number, yaw: number, bank: number) => {
    q.setFromEuler(e.set(pitch, yaw, bank))
      .premultiply(inverse)
      .multiply(rest);
    joint.quaternion.multiply(q);
  };
}

export function morph(root: THREE.Group, names: readonly string[]) {
  const parts = names.map((name) => {
    const part = panel(root, name);
    const keys = part.morphTargetDictionary;
    const weights = part.morphTargetInfluences;
    if (!keys || !weights) throw new Error('Missing keys for ' + name);
    return { keys, weights };
  });
  return (pose: Readonly<Record<string, number>>) => {
    for (const { keys, weights } of parts) {
      for (const [key, index] of Object.entries(keys)) weights[index] = clamp(pose[key] ?? 0, 0, 1);
    }
  };
}
