import * as THREE from 'three';
import type { AthleteFrame, AthleteModel } from './athlete-cue';
import type { Effort } from './athlete-effort';
import { finishGesture } from './athlete-recovery';
import type { FingerReturn } from './athlete-return';
import { rhythmFor } from './athlete-rhythm';

const flexions = [
  ['Knee', 'Shin', 1.53, 2.44],
  ['Curl', 'Forearm', 1.17, 2.12],
  ['Sleeve', 'Arm', 0.79, 1.71],
  ['Crease', 'Thigh', 1.02, 1.85],
] as const;

// The same corrections work on both Blender Actions and layered motion.
// Drive them from the actual bend after the last pose adjustment.
export const createMuscleKeys = (root: THREE.Group, model: AthleteModel) => {
  const shapes = new Map<string, Array<(weight: number) => void>>();
  for (const panel of ['Figure', 'Yoke', 'Flaps', 'Bolero']) {
    root.getObjectByName(panel)?.traverse((part) => {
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
  }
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
    const thumbIn = shapes.get('ThumbGrip' + side) ?? [];
    const thumbOut = shapes.get('ThumbFree' + side) ?? [];
    const hand = root.getObjectByName('Hand' + side)!;
    const point = new THREE.Vector3(),
      center = point.clone();
    const tensionAtHand = { curl: 0, thumb: 0 };
    return ({ time, cue, runner, phase }: AthleteFrame, effort: Effort, recover?: FingerReturn) => {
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
      const { rise, open } = finishGesture(model, t);
      const celebrate = runner.rank === 1 && side === 'L';
      const ease = celebrate ? lerp(1, -0.48, open) : -0.84;
      tension = lerp(tension, ease, rise);
      // Phase rather than the last rendered pose also works across replay cuts.
      const turn = phase * 2 * Math.PI + (side === 'L' ? 0 : Math.PI);
      const swing = cue === 'run' || cue === 'launch' ? smoothstep(time, 0, 0.22) : 0;
      const rolling = swing * (1 - rise);
      tensionAtHand.curl = clamp(0.96 * tension + 0.215 * rolling * Math.sin(turn - 0.53), -1, 1);
      tensionAtHand.thumb = clamp(0.87 * tension + 0.292 * rolling * Math.sin(turn - 1.21), -1, 1);
      recover?.(point, tensionAtHand);
      const { curl, thumb } = tensionAtHand;
      for (const set of grip) set(Math.max(0, curl));
      for (const set of release) set(Math.max(0, -curl));
      for (const set of thumbIn) set(Math.max(0, thumb));
      for (const set of thumbOut) set(Math.max(0, -thumb));
    };
  };
  const left = digits('L'),
    right = digits('R');
  return (
    inhale: number,
    frame: AthleteFrame,
    effort: Effort,
    fingers?: { left: FingerReturn; right: FingerReturn },
  ) => {
    left(frame, effort, fingers?.left);
    right(frame, effort, fingers?.right);
    for (const { joint, rest, apply, low, high } of cues) {
      const amount = THREE.MathUtils.smoothstep(joint.quaternion.angleTo(rest), low, high);
      for (const set of apply) set(amount);
    }
    for (const set of breath) set(inhale);
  };
};
