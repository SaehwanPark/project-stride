import * as THREE from 'three';

const flexions = [
  ['Knee', 'Shin', 0.77, 2.51],
  ['Curl', 'Forearm', 0.63, 1.98],
  ['Sleeve', 'Arm', 0.41, 1.59],
  ['Crease', 'Thigh', 0.66, 1.73],
] as const;

// The same corrections work on both Blender Actions and layered motion.
// Drive them from the actual bend after the last pose adjustment.
export const createMuscleKeys = (root: THREE.Group) => {
  const shapes = new Map<string, Array<(weight: number) => void>>();
  root.getObjectByName('Figure')?.traverse((part) => {
    if (!(part instanceof THREE.SkinnedMesh)) return;
    const weights = part.morphTargetInfluences;
    if (!weights) return;
    for (const [name, i] of Object.entries(part.morphTargetDictionary ?? {})) {
      const channels = shapes.get(name) ?? [];
      channels.push((weight) => {
        weights[i] = weight;
      });
      shapes.set(name, channels);
    }
  });
  const cues: Array<{
    joint: THREE.Object3D;
    rest: THREE.Quaternion;
    apply: Array<(weight: number) => void>;
    low: number;
    high: number;
  }> = [];
  for (const side of ['L', 'R']) {
    for (const [key, stem, low, high] of flexions) {
      const joint = root.getObjectByName(stem + side);
      const apply = shapes.get(key + side);
      if (!joint || !apply) continue;
      cues.push({ joint, rest: joint.quaternion.clone(), apply, low, high });
    }
  }
  const breath = shapes.get('Breath') ?? [];
  return (inhale: number) => {
    for (const { joint, rest, apply, low, high } of cues) {
      const amount = THREE.MathUtils.smoothstep(joint.quaternion.angleTo(rest), low, high);
      for (const set of apply) set(amount);
    }
    for (const set of breath) set(inhale);
  };
};
