import { MathUtils } from 'three';
import type { Body } from './athlete-body';
import type { AthleteFrame, AthleteModel } from './athlete-cue';

// Phase and forearm lag are in radians of a full gait cycle. The other
// angles are in degrees. A positive bias opens the left elbow further.
interface Stroke {
  phase: number;
  lag: number;
  chest: number;
  reach: number;
  width: number;
  bias: number;
}

const strokes: Readonly<Record<AthleteModel, Stroke>> = {
  Iseol: { phase: 0.69, lag: 0.52, chest: 3.8, reach: 5.4, width: 3.6, bias: 1.1 },
  Aoi: { phase: -0.23, lag: 0.31, chest: 2.6, reach: 6.7, width: 4.8, bias: 0.3 },
  Mina: { phase: 0.15, lag: 0.65, chest: 3.3, reach: 4.8, width: 4.7, bias: -1.8 },
  Ren: { phase: 0.73, lag: 0.82, chest: 2.8, reach: 6.3, width: 2, bias: 0.3 },
  Kai: { phase: 1.01, lag: 0.94, chest: 5.1, reach: 6.7, width: 5.9, bias: 0.8 },
  Sora: { phase: -0.51, lag: 0.25, chest: 2.5, reach: 5.6, width: 3.5, bias: 0.5 },
  Yuzu: { phase: 1.18, lag: 0.72, chest: 4.6, reach: 4.9, width: 5.5, bias: 0.6 },
  Aki: { phase: 0.52, lag: 0.39, chest: 2.4, reach: 5.1, width: 1.4, bias: -0.4 },
};

export const createRebound = (body: Body, model: AthleteModel) => {
  const { phase, lag, chest, reach, width, bias } = strokes[model];
  const { smoothstep } = MathUtils;
  return (frame: AthleteFrame) => {
    if (frame.cue !== 'run' && frame.cue !== 'launch') return;
    const weight =
      smoothstep(frame.speed, 1, 13) *
      (1 - smoothstep(frame.runner.afterLineSec ?? 0, 0.06, 0.52)) *
      (frame.reduced ? 0.4 : 1);
    if (!weight) return;

    // Keep the release on the recorded foot phase. A cut into a pass must
    // not need the previous camera's pose, or move the planted foot or gaze.
    const t = frame.phase * 2 * Math.PI - phase;
    const twist = chest * weight * Math.sin(t + 0.43);
    const drive = reach * weight * Math.sin(t);
    const follow = 1.31 * reach * weight * Math.sin(t - lag);
    body.start();
    body.chest(0, -twist, 0.39 * twist);
    body.neck();
    const swing = (d: number, arm: Body['left']) => {
      const space = weight * (d * width + bias) * (0.78 + 0.22 * d * Math.sin(t - lag));
      arm.upper(d * drive, 0.39 * twist - 0.41 * space, space);
      arm.lower(d * follow, 0.18 * twist + 0.27 * space, 0.88 * space);
    };
    swing(1, body.left);
    swing(-1, body.right);
  };
};
