import { createIsolKit } from './isol-kit';
import { Bone, MathUtils, type Group } from 'three';
import type { AthleteFrame, AthleteModel } from './athlete-cue';
import { swivel, type GarmentWind } from './athlete-hair';

const { clamp, smoothstep } = MathUtils;
type Cut = { stiffness: number; flutter: number; lead: number; bias: number; spread: number };

// A compact wedge recovers sooner than a long, lined vent. Bias favours
// the long side of a split jacket, lead places the snap within the stride.
const cuts: Readonly<Record<Exclude<AthleteModel, 'Iseol'>, Cut>> = {
  Aoi: { stiffness: 30, flutter: 5.2, lead: 0.14, bias: 0.11, spread: 4.8 },
  Mina: { stiffness: 18, flutter: 6.4, lead: 1.62, bias: -0.37, spread: 5.5 },
  Ren: { stiffness: 22, flutter: 7.9, lead: 1.36, bias: -0.05, spread: 4.9 },
  Kai: { stiffness: 16, flutter: 8.6, lead: 1.93, bias: 0.02, spread: 4.2 },
  Sora: { stiffness: 33, flutter: 5.7, lead: 0.95, bias: 0.13, spread: 4.8 },
  Yuzu: { stiffness: 25, flutter: 8.4, lead: 0.31, bias: -0.08, spread: 6.8 },
  Aki: { stiffness: 28, flutter: 3.8, lead: 1.48, bias: 0.03, spread: 2.5 },
};

const hinge = (root: Group, name: string) => {
  const bone = root.getObjectByName(name);
  if (!(bone instanceof Bone)) throw new Error('Missing jacket joint ' + name);
  return swivel(bone);
};

export const createHem = (root: Group, model: AthleteModel) => {
  if (model === 'Iseol') return createIsolKit(root);
  const { stiffness, flutter, lead, bias, spread } = cuts[model];
  let speed = 0;
  const side = (suffix: string, sign: number) => {
    const inner = hinge(root, 'Hem' + suffix);
    const outer = hinge(root, 'Edge' + suffix);
    let fold = 0,
      tip = 0,
      velocity = 0,
      drift = 0;
    return (
      frame: AthleteFrame,
      { dt, reset, flow, shelter, lift, amt }: GarmentWind,
      acceleration: number,
    ) => {
      const phase = 2 * Math.PI * frame.phase - lead;
      const air = flow * (1 - 0.78 * shelter);
      const drive = smoothstep(frame.speed, 14, 23);
      const sway = amt * air * (sign * Math.sin(phase) + 0.42 * Math.cos(phase * 2 - lead));
      const open = air * (5.1 + 2.1 * drive - 3.8 * lift) - 3.8 * lift + 0.43 * acceleration;
      const target = open + 0.49 * flutter * sway * (1 + sign * bias);
      const bank = amt * clamp(frame.lean * 21, -5.2, 5.2);
      if (reset) {
        // No stored gust survives an edit or a seek into the middle of a draft.
        fold = target;
        tip = 0;
        velocity = 0;
        drift = bank;
      } else if (dt > 0) {
        // A relatively stiff seam carries the much softer free edge.
        const n = Math.ceil(dt * 160);
        const h = dt / n;
        for (let i = 0; i < n; i++) {
          fold += (target - fold) * (1 - Math.exp(-h * stiffness * 1.7));
          drift += (bank - drift) * (1 - Math.exp(-h * stiffness * 0.68));
          const curve = 0.58 * fold + sway * flutter * (1 + sign * bias) - 1.8 * air;
          velocity += h * stiffness * (stiffness * (curve - tip) - 1.37 * velocity);
          tip += h * velocity;
        }
      }
      inner(clamp(fold, -5.2, 11.5), 0.34 * drift - sign * spread * air, sign * 0.81 * sway);
      outer(clamp(tip, -10, 13), 0.61 * drift - sign * 1.3 * sway, sign * 2.4 * sway);
    };
  };
  const left = side('L', 1),
    right = side('R', -1);
  return (frame: AthleteFrame, wind: GarmentWind) => {
    const change = wind.reset || wind.dt <= 0 ? 0 : (frame.speed - speed) / wind.dt;
    const acceleration = wind.amt * clamp(change, -9, 11);
    speed = frame.speed;
    left(frame, wind, acceleration);
    right(frame, wind, acceleration);
  };
};
