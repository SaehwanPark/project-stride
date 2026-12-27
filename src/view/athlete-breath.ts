import { MathUtils } from 'three';
import type { AthleteFrame, AthleteModel } from './athlete-cue';
import type { FaceTiming } from './athlete-rhythm';

const { smoothstep: smooth } = MathUtils;
export const pulse = (t: number, start: number, peak: number, end: number) =>
  smooth(t, start, peak) * (1 - smooth(t, peak, end));

// The eyes find a mark first. Seconds relative to that mark on the grid,
// then fractions of one continuous breath while running.
const timing = {
  Iseol: { delay: 0.51, tail: 0.61, peak: 0.52, end: 0.94, depth: 0.92 },
  Aoi: { delay: 0.27, tail: 0.36, peak: 0.27, end: 0.54, depth: 0.74 },
  Mina: { delay: 0.58, tail: 0.64, peak: 0.55, end: 0.91, depth: 0.72 },
  Ren: { delay: 0.34, tail: 0.53, peak: 0.39, end: 0.78, depth: 0.66 },
  Kai: { delay: 0.42, tail: 0.47, peak: 0.64, end: 0.98, depth: 1 },
  Sora: { delay: 0.24, tail: 0.28, peak: 0.23, end: 0.45, depth: 0.85 },
  Yuzu: { delay: 0.49, tail: 0.44, peak: 0.48, end: 0.84, depth: 0.82 },
  Aki: { delay: 0.31, tail: 0.39, peak: 0.36, end: 0.7, depth: 0.84 },
} as const;

export const readBreath = (
  model: AthleteModel,
  face: FaceTiming | undefined,
  frame: AthleteFrame,
) => {
  const { runner, cue, time, phase } = frame;
  const { delay, tail, peak, end, depth } = timing[model];
  if (cue === 'idle') return { lips: 0, focus: 0 };
  if (cue === 'grid') {
    const t = time - (face?.check ?? (model === 'Aoi' ? 1.18 : 1.28));
    let focus = pulse(t, -0.56, -0.19, 0.39);
    let lips = depth * pulse(t, -0.04, delay, delay + tail);
    if (model === 'Kai') focus += 0.65 * pulse(t, -1.1, -0.81, -0.56);
    if (model === 'Sora') lips += 0.55 * pulse(t, 0.55, 0.75, 1.04);
    return { lips, focus };
  }

  const t = (runner.breathCount + (face?.exhale ?? 0)) % 1;
  const pull = 0.5 + 0.5 * Math.cos(2 * Math.PI * phase - 0.33);
  const launch = cue === 'launch' ? smooth(time, 0, 0.26) : 1;
  let lips = pulse(t, 0.035, peak, end);
  let focus = 0;
  // The early exhale and the longer release occupy separate parts of the cycle.
  if (model === 'Kai') lips = 0.29 * pulse(t, 0, 0.14, 0.27) + pulse(t, 0.29, peak, end);
  if (model === 'Sora') lips += 0.55 * pulse(t, 0.51, 0.7, 0.91);
  if (model === 'Ren') focus = 0.52 * pull;
  if (model === 'Yuzu') {
    focus = 0.9 * pull;
    lips *= 1 - 0.73 * pull;
  }
  if (model === 'Aki') lips *= 0.58 + 0.42 * pull;
  return { lips: lips * launch, focus };
};
