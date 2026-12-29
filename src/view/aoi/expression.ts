import * as THREE from 'three';
import { panel } from '../rival/bind';
import type { AthleteFrame } from '../athlete-cue';
import type { Intent } from './intent';

const { smoothstep: s, clamp } = THREE.MathUtils;

function channel(part: THREE.SkinnedMesh) {
  const ids = part.morphTargetDictionary,
    weights = part.morphTargetInfluences;
  if (!ids || !weights) throw new Error('Missing deformation keys ' + part.name);
  return (key: string, weight: number) => {
    const index = ids[key];
    if (index !== undefined) weights[index] = clamp(weight, 0, 1);
  };
}

// Use the painted midpoint for large shape changes. The lip aperture, iris,
// lashes and chin follow the same stroke at half breath or mid blink.
function shaped(value: number) {
  return [1 - Math.abs(2 * value - 1), Math.max(0, value * 2 - 1)] as const;
}

export function expression(root: THREE.Group) {
  const face = ['Gaze', 'Mouth', 'Face'].map((name) => channel(panel(root, name)));
  const arm = channel(panel(root, 'Shoulders')),
    leg = channel(panel(root, 'Quads'));
  return ({ runner: r, time, phase, cue }: AthleteFrame, load: Intent, running: number) => {
    const { pass, tired, after } = load;
    const eyes = pass.eyes * Math.abs(pass.side);
    const win = r.finishTick !== null && r.rank === 1 ? s(after, 0.35, 1.16) : 0;
    const narrow = running * 0.52 * (1 - tired);
    const force = running * load.kick * 0.73 * (1 - pass.breath);
    const sweep = (time + 1.624) % 3.73;
    const blink = s(sweep, 0, 0.05) * (1 - s(sweep, 0.074, 0.15)) * (1 - eyes);
    const breath = 0.5 - 0.5 * Math.cos(r.breathCount * 2 * Math.PI);
    const air = Math.max(
      pass.breath,
      (cue === 'grid' ? 0.09 : 0.2 + 0.68 * tired + 0.51 * load.braking) * breath,
    );
    const [half, open] = shaped(air);
    const [lower, shut] = shaped(blink);
    const [part, joy] = shaped(win);
    const available = (1 - win) * (1 - force);
    for (const put of face) {
      put('OpenHalf', part);
      put('Joy', joy);
      put('Clench', force * (1 - win));
      put('Inhale', open * available);
      put('HalfBreath', half * available);
      put('LookLeft', pass.side > 0 ? eyes * available : 0);
      put('LookRight', pass.side < 0 ? eyes * available : 0);
      put('HalfClose', lower * available * (1 - eyes));
      put('Close', shut * available * (1 - eyes));
      put('Narrow', narrow * available * (1 - eyes) * (1 - blink));
    }
    for (const side of ['L', 'R']) {
      const t = (phase + (side === 'L' ? 0 : 0.5)) % 1;
      const shoulder =
        s(t, 0.53, 0.71) * (1 - s(t, 0.76, 1.05)) + 0.51 * s(t, 0.1, 0.2) * (1 - s(t, 0.32, 0.53));
      const fold = s(t, 0.23, 0.54) * (1 - s(t, 0.63, 0.91));
      arm('Shoulder' + side, running * shoulder);
      leg('Fold' + side, running * fold);
    }
    return { eyes: pass.side * eyes, breath: air, blink };
  };
}

export function secondary(root: THREE.Group) {
  const locks: { part: THREE.Bone; bind: THREE.Quaternion; cloth: boolean }[] = [];
  root.traverse((part) => {
    if (!(part instanceof THREE.Bone)) return;
    const cloth = /^(Hem|Fold|Back)[LR]$/.test(part.name);
    if (cloth || part.name.startsWith('Bob'))
      locks.push({ part, bind: part.quaternion.clone(), cloth });
  });
  // Lag and rebound are keyed per lock. Release the deflection as the pack shields
  // the runner or she runs out of momentum beyond the timing line.
  return (load: Intent, frame: AthleteFrame) => {
    const scale = frame.cue === 'launch' || frame.cue === 'grid' ? 1 : 0.34 + 0.66 * load.air;
    for (const { part, bind, cloth } of locks) {
      const response = cloth ? 0.38 + 0.62 * scale : scale;
      part.quaternion.slerp(bind, 1 - response);
    }
  };
}
