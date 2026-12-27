import { MathUtils } from 'three';
import type { AthleteModel } from './athlete-cue';

// Seconds until the shoulders settle, arm arc and head turn in degrees.
// The runner's position, support and recorded placing stay on the race clock.
type Recovery = { settle: number; arc: number; turn: number; tip: number; hold: number };
export const recovery: Record<AthleteModel, Recovery> = {
  Iseol: { settle: 2.52, arc: 12, turn: -11, tip: 4, hold: 1.43 },
  Aoi: { settle: 2.17, arc: 9, turn: 14, tip: 9, hold: 1.25 },
  Mina: { settle: 2.41, arc: 10, turn: -5, tip: 6, hold: 1.37 },
  Ren: { settle: 2.84, arc: 16, turn: 4, tip: 2, hold: 1.61 },
  Kai: { settle: 2.91, arc: 20, turn: -8, tip: 12, hold: 1.72 },
  Sora: { settle: 1.92, arc: 8, turn: 9, tip: 7, hold: 1.1 },
  Yuzu: { settle: 2.34, arc: 14, turn: -12, tip: 8, hold: 1.35 },
  Aki: { settle: 2.29, arc: 11, turn: 6, tip: 5, hold: 1.53 },
};

export const finishGesture = (model: AthleteModel, seconds: number) => {
  const { hold, settle } = recovery[model];
  const { smoothstep } = MathUtils;
  const rise = smoothstep(seconds, 0.13 * settle, 0.41 * settle);
  const open = smoothstep(seconds, hold, hold + 0.31 * settle);
  return { rise, open };
};
