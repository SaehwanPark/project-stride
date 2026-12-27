import type { AthleteModel } from './athlete-cue';

export interface FaceTiming {
  // Seconds on the grid, then UV offsets in the iris atlas.
  readonly check: number;
  readonly firstBlink: number;
  readonly nextBlink: number | null;
  readonly lookX: number;
  readonly lookY: number;
  readonly breathe: number;
  readonly focus: number;
  readonly ease: number;
  readonly blinkPeriod: number;
  readonly blinkOffset: number;
  readonly exhale: number;
  readonly mouth: number;
}

export interface PassTiming {
  // Degrees in the runner frame. Lead and release are seconds relative to the pass.
  readonly glance: number;
  readonly twist: number;
  readonly pitch: number;
  readonly tilt: number;
  readonly shrug: number;
  readonly drive: number;
  readonly leadIn: number;
  readonly release: number;
}

interface Rhythm {
  readonly face: FaceTiming;
  readonly pass: PassTiming;
  readonly grip: readonly [left: number, right: number, runningBias: number];
}

type Rival = Exclude<AthleteModel, 'Iseol' | 'Aoi'>;

// Keep the two original performances intact, including the side-by-side replay.
const rhythms: Readonly<Record<Rival, Rhythm>> = {
  Mina: {
    grip: [-0.743, 0.72, -0.143],
    face: {
      check: 1.33,
      firstBlink: 0.76,
      nextBlink: 2.11,
      lookX: -0.074,
      lookY: -0.091,
      breathe: 0.75,
      focus: 0.82,
      ease: 0.42,
      blinkPeriod: 3.95,
      blinkOffset: 0.14,
      exhale: 0.29,
      mouth: 0.31,
    },
    pass: {
      glance: 25,
      twist: 9,
      pitch: 4,
      tilt: 2,
      shrug: 5,
      drive: 0.78,
      leadIn: 0.18,
      release: 0.27,
    },
  },
  Ren: {
    grip: [0.958, 0.93, 0.1],
    face: {
      check: 1.65,
      firstBlink: 0.572,
      nextBlink: 2.537,
      lookX: 0.051,
      lookY: 0.013,
      breathe: 0.65,
      focus: 0.48,
      ease: 0.86,
      blinkPeriod: 4.84,
      blinkOffset: 0.392,
      exhale: 0.71,
      mouth: 0.216,
    },
    pass: {
      glance: 19,
      twist: 6,
      pitch: -0.4,
      tilt: -0.65,
      shrug: 0.3,
      drive: 0.588,
      leadIn: 0.262,
      release: 0.288,
    },
  },
  Kai: {
    grip: [0.961, 0.963, 0.175],
    face: {
      check: 1.94,
      firstBlink: 0.62,
      nextBlink: 2.29,
      lookX: 0.026,
      lookY: -0.07,
      breathe: 0.91,
      focus: 0.98,
      ease: 0.16,
      blinkPeriod: 4.94,
      blinkOffset: 2.02,
      exhale: 0.57,
      mouth: 0.42,
    },
    pass: {
      glance: 12,
      twist: 9,
      pitch: 7,
      tilt: 3,
      shrug: 6,
      drive: 1.12,
      leadIn: 0.21,
      release: 0.18,
    },
  },
  Sora: {
    grip: [-0.654, 0.45, 0.052],
    face: {
      check: 1.12,
      firstBlink: 0.63,
      nextBlink: 1.47,
      lookX: -0.048,
      lookY: -0.047,
      breathe: 0.71,
      focus: 0.63,
      ease: 0.8,
      blinkPeriod: 3.52,
      blinkOffset: 1.11,
      exhale: 0.07,
      mouth: 0.37,
    },
    pass: {
      glance: 24,
      twist: 4,
      pitch: 1,
      tilt: -5,
      shrug: 3,
      drive: 0.83,
      leadIn: 0.08,
      release: 0.25,
    },
  },
  Yuzu: {
    grip: [-0.94, -0.82, -0.258],
    face: {
      check: 1.46,
      firstBlink: 1.045,
      nextBlink: null,
      lookX: 0.019,
      lookY: 0.024,
      breathe: 0.56,
      focus: 0.88,
      ease: 0.44,
      blinkPeriod: 4.46,
      blinkOffset: 0.3,
      exhale: 0.38,
      mouth: 0.24,
    },
    pass: {
      glance: 17,
      twist: 12,
      pitch: 4,
      tilt: -2,
      shrug: 9,
      drive: 0.99,
      leadIn: 0.13,
      release: 0.36,
    },
  },
  Aki: {
    grip: [0.98, 0.909, 0.265],
    face: {
      check: 1.03,
      firstBlink: 0.55,
      nextBlink: 1.94,
      lookX: 0.087,
      lookY: 0.021,
      breathe: 0.42,
      focus: 0.66,
      ease: 0.53,
      blinkPeriod: 3.63,
      blinkOffset: 1.68,
      exhale: 0.83,
      mouth: 0.285,
    },
    pass: {
      glance: 29,
      twist: 5,
      pitch: -2,
      tilt: 5,
      shrug: 4,
      drive: 0.86,
      leadIn: 0.17,
      release: 0.22,
    },
  },
};

export const rhythmFor = (model: AthleteModel) =>
  model === 'Iseol' || model === 'Aoi' ? undefined : rhythms[model];
