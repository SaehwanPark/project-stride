import { MathUtils } from 'three';
import type { AthleteModel } from './athlete-cue';

type Turn = (pitch: number, yaw: number, roll?: number) => void;
export interface HairRig {
  readonly tail: readonly [Turn, Turn, Turn, Turn];
  readonly left: Turn;
  readonly right: Turn;
}

interface Motion {
  readonly lift: number;
  readonly yaw: number;
  readonly lean: number;
  readonly flow: number;
  readonly pressure: number;
  readonly cover: number;
  readonly sag: number;
  readonly drift: number;
  readonly swing: number;
  readonly kick: number;
  readonly phase: number;
  readonly roll: number;
  readonly wind: (delay: number) => number;
}

type Style = (rig: HairRig, motion: Motion) => void;

// The same wind reaches different pivots. Each angle is local to its link.
export const haircuts: Readonly<Record<AthleteModel, Style>> = {
  Iseol: (
    { tail, left, right },
    { lift, flow, pressure, cover, sag, drift, swing, kick, phase, roll, wind },
  ) => {
    // The arm rises behind the head on a deep drive. Hold the arch above
    // that corridor. On an upright, spent torso the ends should drop again.
    const wake = flow * (1 - 0.86 * sag) * (0.74 + 0.26 * lift);
    const arch = wake * (17.6 + 8.9 * cover);
    tail[0](
      arch - 23 + 17 * lift + flow * 2 - 11 * cover + pressure + sag * 19 + swing * 0.34,
      -18 - 2.5 * wake + drift * 0.63 - 4 * roll * Math.sin(phase),
      7,
    );
    tail[1](
      -21 + 15 * lift + wake * 3.2 + kick * 0.48 + swing * 0.87 + 4.6 * wind(0.77),
      -12 + drift * 0.23 - 4 * roll * Math.sin(phase - 1.13),
      3,
    );
    tail[2](
      -12 + 11 * lift + swing * 1.42 + 8.3 * wind(2.21),
      -7 + 5.3 * roll * Math.cos(phase - 1.33),
      -7,
    );
    tail[3](
      -6 + 17 * lift + swing * 0.96 - kick * 1.82 + 12.4 * wind(3.86),
      11 + 8.5 * roll * Math.cos(phase - 2.27),
      2,
    );
    const base = -22 + 19 * lift + sag * 11 + swing * 1.66;
    left(base - 5 + 10 * wind(2.01), -14 - 7 * wake + drift * 0.36, 7);
    right(base + 4 + kick + 12 * wind(1.39), 17 + 7 * wake + 0.55 * drift, -4);
  },
  Aoi: (
    { tail, left, right },
    { flow, pressure, cover, drift, swing, kick, phase, roll, wind },
  ) => {
    const liftTip = flow * (20 + pressure * 0.46 - 3.8 * cover) - 4.4;
    tail[0](liftTip * 0.55 + swing * 0.89, drift * 0.4, roll * 2.6);
    tail[1](0.63 * liftTip + swing * 0.78 + wind(0.8) * 4, drift * 0.48, -2);
    tail[2](0.38 * swing - 1.12 * kick + wind(1.74) * 6, 4 * roll * Math.cos(phase), 2);
    tail[3](1.2 * swing - 1.2 * kick + wind(3.12) * 10, 5 * roll * Math.sin(phase), -3);
    const flick = 1.28 * swing + liftTip + 7.2 * wind(2);
    left(flick - kick, -flow * 13 + 0.42 * drift, flow * 2);
    right(flick + kick + 4 * wind(1.2), flow * 15 + 0.46 * drift, -flow * 3);
  },
  Mina: (
    { tail, left, right },
    { lift, yaw, lean, flow, pressure, drift, swing, kick, phase, roll, wind },
  ) => {
    const plane = MathUtils.clamp(-yaw * 0.96 + 0.29 * lean, -27, 27);
    tail[0](5 + lift * 17 + 8 * flow + swing * 0.48, plane + 13 + flow * 12, 3);
    tail[1](swing + 5 * wind(0.86) + 0.14 * pressure, 4 + drift * 0.17, 2);
    tail[2](-4 + 1.13 * swing - kick + 7.5 * wind(1.74), 4 * roll * Math.cos(phase), -3);
    tail[3](-6 + swing - 2.05 * kick + 11 * wind(2.81), 4 * roll * Math.sin(phase - 0.38), 3);
    left(flow * 7 + swing - kick, -3 + drift * 0.51, 1);
    right(flow * 10 + swing + 4 * wind(1.18), 4 + drift * 0.47, -2);
  },
  Ren: ({ tail, left, right }, { flow, drift, swing, kick, phase, roll, wind }) => {
    tail[0](4.9 * flow, drift * 0.18);
    tail[1](swing * 0.36, drift * 0.25, swing * 0.43);
    tail[2](swing * 0.53 - 0.38 * kick + 2 * wind(0.83), drift * 0.32);
    tail[3](swing - kick + wind(2.15) * 7, 3.3 * roll * Math.cos(phase), swing * 1.35);
    left(8 * flow + swing - kick + 6 * wind(0.6), -6 - 4 * flow + 0.61 * drift, 2);
    right(7 * flow + swing + 7 * wind(2.1), 5 + 4 * flow + 0.52 * drift, -3);
  },
  Kai: ({ tail, left, right }, { lift, flow, drift, swing, kick, phase, roll, wind }) => {
    const mass = flow * 8.5 + lift * 3;
    tail[0](mass + swing * 0.31, drift * 0.17, roll * Math.sin(phase) * 1.35);
    tail[1](2.47 * wind(0.34) - kick * 0.47, drift * 0.26);
    tail[2](swing * 0.34 - kick * 0.57 + 5 * wind(1.29), drift * 0.25);
    tail[3](swing - kick + wind(2.47) * 7, 2.2 * Math.cos(phase) * roll, 1);
    left(8 * flow + swing - kick, drift * 0.45 - 2, -2);
    right(7 * flow + swing * 1.16, drift * 0.36 + 2, 1);
  },
  Sora: ({ tail, left, right }, { flow, drift, swing, kick, wind }) => {
    const bounce = 0.36 * swing - 0.2 * kick;
    tail[0](flow * 4 + swing * 0.52, 0.22 * drift);
    tail[1](flow * 3 + bounce, 0.26 * drift);
    tail[2](swing - kick + 3 * wind(1.05), 0);
    tail[3](6 * wind(2.13) + swing, 0);
    left(bounce + 1.62 * wind(0.65), 0.2 * drift - 9 * flow, swing * 0.41 + 1);
    right(bounce + 1.47 * wind(1.41), 0.16 * drift + 9 * flow, -swing * 0.41 - 1);
  },
  Yuzu: (
    { tail, left, right },
    { lift, yaw, lean, flow, pressure, cover, drift, swing, kick, phase, roll, wind },
  ) => {
    const pitch =
      2 + 18 * lift + flow * (17 - 3 * cover) + 1.08 * swing - 0.42 * kick + 0.24 * pressure;
    const trail = -0.98 * yaw + 0.21 * lean + 2 * roll * Math.sin(phase);
    left(pitch + 4 * wind(1.4), trail + 4 - 15 * flow, 0);
    right(pitch + 4 * wind(2.3), trail - 4 + 15 * flow, 0);
    tail[0](swing * 0.6, drift * 0.2);
    tail[1](swing - kick, drift * 0.3);
    tail[2](4 * wind(1.51), drift * 0.1);
    tail[3](9 * wind(2.33), 0);
  },
  Aki: ({ tail, left, right }, { lift, flow, pressure, drift, swing, kick, phase, roll, wind }) => {
    const band = 2 * lift - 1.1 * flow + pressure * 0.28 + swing * 0.47;
    tail[0](band + swing * 0.49, drift * 0.53, roll * 1.5);
    tail[1](band * 0.75 + swing * 0.4 + 0.51 * kick, drift * 0.43, 1.21 * wind(0.77));
    tail[2](
      0.6 * swing - 0.47 * kick + 4 * wind(1.46),
      2.6 * roll * Math.cos(phase),
      -1.34 * wind(0.79),
    );
    tail[3](swing - kick * 0.63 + 7 * wind(2.3), 3 * roll * Math.cos(phase - 0.26), 2 * wind(1.27));
    left(3.2 * flow + band - kick * 0.54, drift * 0.51 - 3, 2);
    right(4 * flow + band + wind(2) * 3, drift * 0.42 + 3, -2);
  },
};
