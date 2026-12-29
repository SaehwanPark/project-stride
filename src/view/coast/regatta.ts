import type { RaceMetric } from '@sim/course-scale';
import { Group, Vector3, type Texture } from 'three';
import { paintedFaces } from './painted-faces';
import { coastModels, type Point } from './coast-models';
import { SEA_LEVEL } from '../bay-reflection';
import { cutSail, silkTexture } from './cut-sail';
const bowEye: Point = [0, 1.121, 4.811];
type Mooring = readonly [x: number, z: number, yaw: number, scale: number];
const tacks = (metre: boolean): Mooring[] => [
  [120, -324, 0.22, 1.01],
  [102, -339, 0.12, 0.89],
  [136, -349, 0.36, 1.22],
  // Keep the swinging masts seaward of the flooded bend and stair cut.
  metre ? [157, -9, 2.66, 1.17] : [113, -10, 2.66, 1.17],
  metre ? [170, -25, 2.49, 0.88] : [126, -27, 2.49, 0.88],
  metre ? [129, 56, 2.81, 0.97] : [100, 39, 2.81, 0.97],
  [339, -425, 2.3, 1.13],
  [367, -419, 2.46, 1.28],
  [353, -449, 2.36, 1.415],
  [-51, 19, 1.7, 1.08],
  [-60, 32, 1.68, 1.22],
  [186, -87, 2.4, 1.1],
  [210, -103, 2.06, 1.16],
  [52, -267, -0.11, 1.24],
  [47, -214, -0.24, 1.05],
];

const keel = 0x162d56;
const white = 0xfff8ed;
const hull = (tint: number, map: Texture | null) => {
  const body = new Group();
  const carved = paintedFaces(),
    rails = coastModels();
  for (const s of [-1, 1]) {
    const x = s * 1.441;
    let old = -1;
    for (let j = 0; j <= 28; j++) {
      const u = j / 28;
      const z = 9.669 * u - 4.866;
      const w = 0.591 * Math.pow(Math.max(0, Math.sin(u * Math.PI)), 0.53);
      const h = 0.784 + 0.321 * u ** 3;
      const p: Point[] = [];
      for (let i = 0; i < 18; i++) {
        const a = (i * Math.PI) / 9;
        p.push([x + w * Math.sin(a), h * Math.cos(a) + 0.065 * u, z + Math.cos(a) * 0.14]);
      }
      old = carved.band(
        p,
        (i) => (i < 2 || i > 16 ? white : i < 3 || i > 15 || (i > 5 && i < 13) ? keel : tint),
        old,
      );
    }
    rails.span([x, 0.71, 0.06], [0, 11.46, 0.383], 0.027, keel);
    rails.span([x, 0.65, -2.98], [0, 11.83, 0.383], 0.029, 0x535d69);
    rails.span([x, 0.72, 3.67], bowEye, 0.083, keel);
    for (let j = 0; j < 4; j++) {
      const z = -3.2 + j * 1.42;
      rails.span([x, 0.73, z], [x, 0.995, z], 0.041, white);
    }
    rails.span([x, 0.99, -3.2], [x, 0.99, 1.09], 0.026, white);
    rails.box([x, 0.846, -1.47], [0.433, 0.18, 2.3], tint);
  }
  rails.box([0, 0.475, -0.74], [2.866, 0.29, 3.85], keel);
  rails.box([0, 0.67, -0.79], [2.65, 0.163, 3.58], 0xbb8262);
  for (const z of [-2.64, 1.11, 3.29]) rails.span([-1.47, 0.71, z], [1.47, 0.71, z], 0.124, white);
  rails.box([0, 0.816, -0.11], [1.54, 0.275, 1.23], white);
  rails.box([0, 1.029, -0.05], [1.34, 0.197, 1.18], keel);
  rails.box([0, 1.192, -0.01], [1.2, 0.14, 0.94], tint);
  rails.span([0, 0.461, 0.383], [0, 12.511, 0.383], 0.128, keel);
  rails.span([0, 1.59, 0.412], [1.009, 1.736, -4.28], 0.095, keel);
  rails.span([0, 11.18, 0.42], [-0.19, 1.041, 4.738], 0.042, white);
  rails.span([0, 12.169, 0.429], [0.122, 12.204, -0.291], 0.05, keel);
  rails.span([0, 0.93, 0.39], [0, 1.14, 4.83], 0.082, white);
  const sail = cutSail(map);
  body.add(sail);
  carved.install(body);
  rails.install(body);
  return { body, sail };
};
// Same two swells as OCEAN_VERT. The local y of the sea plane points to world -z.
const swell = (x: number, z: number, t: number) =>
  SEA_LEVEL +
  0.16 * Math.sin(0.044 * x - 0.029 * z + 0.494 * t) +
  0.12 * Math.cos(0.025 * x + 0.043 * z - 0.714 * t);
const inks = [0xf25545, 0x2a77dc, 0x0cac9b, 0xf79a25] as const;
export const buildCoastalSailboats = (metric: RaceMetric) => {
  const group = new Group();
  const palette = new Map<number, Texture | null>(inks.map((c) => [c, silkTexture(c)]));
  const eye = new Vector3(...bowEye);
  const yachts = tacks(metric.kind === 'metre').map(([x, z, yaw, size], i) => {
    const dye = inks[i % inks.length] ?? inks[0];
    const { body: craft, sail } = hull(dye, palette.get(dye) ?? null);
    const tie = coastModels();
    tie.turret([0, 0.016, 7.116], [0.336, 0.54, 0.336], 0xff7648);
    tie.turret([0, 0.346, 7.116], [0.19, 0.226, 0.19], white);
    tie.span(bowEye, [0, 0.16, 5.98], 0.046, 0x735b40);
    tie.span([0, 0.16, 5.98], [0, 0.094, 7.075], 0.043, 0x8c7451);
    const swing = new Group();
    tie.install(swing);
    swing.scale.setScalar(size);
    swing.add(craft);
    group.add(swing);
    return { craft, swing, x, z, yaw, sail };
  });
  return {
    group,
    update(t: number) {
      for (const { craft, swing, x, z, yaw, sail } of yachts) {
        const echo = t * 0.581 + x * 0.143 + z * 0.174;
        swing.rotation.y = yaw + 0.045 * Math.cos(echo * 0.581);
        swing.position.set(x, swell(x, z, t), z);
        craft.rotation.set(
          0.013 * Math.cos(echo),
          0.017 * Math.sin(echo * 0.911),
          -0.041 + 0.032 * Math.cos(1.056 * t + z),
          'YXZ',
        );
        // Rotating about the hull origin would lift the bow clear of the mooring line.
        craft.position.copy(eye).applyQuaternion(craft.quaternion).negate().add(eye);
        if (sail.morphTargetInfluences)
          sail.morphTargetInfluences[0] =
            0.57 + 0.391 * Math.sin(t * 2.14 + z * 0.31) + 0.034 * Math.cos(t * 5.13 + x);
      }
    },
  };
};
