import * as THREE from 'three';
import type { AthleteFrame, AthleteModel } from './athlete-cue';
import type { Effort } from './athlete-effort';
import { rhythmFor } from './athlete-rhythm';

const flexions = [
  ['Knee', 'Shin', 0.77, 2.51],
  ['Curl', 'Forearm', 0.63, 1.98],
  ['Sleeve', 'Arm', 0.41, 1.59],
  ['Crease', 'Thigh', 0.66, 1.73],
] as const;

// The same corrections work on both Blender Actions and layered motion.
// Drive them from the actual bend after the last pose adjustment.
export const createMuscleKeys = (root: THREE.Group, model: AthleteModel) => {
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
  const rhythm = rhythmFor(model);
  const sternum = root.getObjectByName('Rib')!;
  const digits = (side: 'L' | 'R') => {
    const grip = shapes.get('Grip' + side) ?? [];
    const release = shapes.get('Free' + side) ?? [];
    const hand = root.getObjectByName('Hand' + side)!;
    const point = new THREE.Vector3(),
      center = point.clone();
    return ({ time, cue, runner }: AthleteFrame, effort: Effort) => {
      const { smoothstep, lerp, clamp } = THREE.MathUtils;
      root.worldToLocal(hand.getWorldPosition(point));
      root.worldToLocal(sternum.getWorldPosition(center));
      const raised = smoothstep(point.y - center.y, -0.23, 0.16);
      const forward = smoothstep(point.z - center.z, -0.18, 0.312);
      const drive = raised * 0.385 + forward * 0.615;
      const push = Math.max(effort.sprint * 0.46, effort.hold * 0.65, effort.crush * 0.63);
      let tension = clamp(lerp(-0.668, 0.749, drive) + push, -1, 1);
      if (cue === 'idle') tension = -0.76;
      if (cue === 'grid') tension = lerp(-0.57, 0.53, smoothstep(time, 2.68, 4.9));
      if (cue === 'launch') tension = 0.65;
      if (rhythm) {
        const [leftGrip, rightGrip, bias] = rhythm.grip;
        const at = rhythm.face.check;
        if (cue === 'grid') {
          const close =
            smoothstep(time, at - 0.61, at - 0.08) * (1 - smoothstep(time, at + 0.15, at + 0.75));
          tension = lerp(tension, side === 'L' ? leftGrip : rightGrip, close);
        } else if (cue !== 'idle') {
          tension = clamp(tension + bias, -1, 1);
        }
      }
      const t = runner.afterLineSec ?? 0;
      const lift = smoothstep(t, 0.26, 0.94);
      const lower = smoothstep(t, 1.56, 2.36);
      const celebrate = runner.rank === 1 && side === 'L';
      const ease = celebrate ? lerp(1, -0.48, lower) : -0.84;
      tension = lerp(tension, ease, lift);
      for (const set of grip) set(Math.max(0, tension));
      for (const set of release) set(Math.max(0, -tension));
    };
  };
  const left = digits('L'),
    right = digits('R');
  return (inhale: number, frame: AthleteFrame, effort: Effort) => {
    left(frame, effort);
    right(frame, effort);
    for (const { joint, rest, apply, low, high } of cues) {
      const amount = THREE.MathUtils.smoothstep(joint.quaternion.angleTo(rest), low, high);
      for (const set of apply) set(amount);
    }
    for (const set of breath) set(inhale);
  };
};
