import * as THREE from 'three';
import type { Cluster } from './grove/petal-shadow';
import type { CompiledTrack } from '@sim/track-math';
import { SEA_LEVEL } from './bay-reflection';
import { plantTrees } from './grove/orchard-tree';
import { FURNITURE_LAYER } from './static-shade';
import type { FoliageCardAssets } from './foliage-cards';
import { type Verge, verge } from './grove/verge';
import { coastModels, type Point } from './coast/coast-models';
import { type Paint, paintedFaces } from './coast/painted-faces';
import { shrineClearance } from './shrine-clearance';
import { createViewRng } from './toon-utils';

type Rock = readonly [station: number, level: number, scale: number];
const spring: Rock[] = [
  [0.773, 0.41, 0.712],
  [-0.775, 0.67, 0.641],
  [-0.783, 0.24, 0.46],
  [0.81, 0.379, 0.63],
  [0.817, 0.811, 0.711],
  [-0.814, -0.393, 0],
  [-0.845, 0.311, 0.615],
  [-0.883, 0.434, 0.663],
  [0.884, 0.153, 0],
  [0.904, 0.768, 0.674],
  [0.914, 0.512, 0.752],
];
const port: Rock[] = [
  [0.776, 0.241, 0.76],
  [0.789, 0.43, 0.632],
  [-0.787, -0.11, 0],
  [-0.812, 1.161, 0.711],
  [0.82, 0.27, 0.573],
  [0.847, 1.219, 0.672],
  [-0.841, 0.166, 0.604],
  [-0.877, 0.642, 0.601],
  [0.893, 0.341, 0.687],
];
const tau = Math.PI * 2;

function reef(p: Paint, site: Verge, dusk: boolean, roll: () => number) {
  const { aim, top } = site;
  const floor = SEA_LEVEL - top;
  return (d: number, h: number, s: number, w: number) => {
    const count = 11;
    const start = roll() * tau;
    const drift = roll() * 0.78 - 0.39;
    const shade = 0.82 + roll() * 0.311;
    const piers = Array.from({ length: count }, (_, j) => {
      const a = start + (tau * j) / count;
      const k = w * (0.887 + 0.154 * roll());
      return [k * Math.cos(a), k * Math.sin(a), roll() - 0.5] as const;
    });
    const wet = dusk ? 0x432a49 : 0x334054;
    const ash = dusk ? 0xa44e55 : 0x67657b;
    const lime = dusk ? 0xca7671 : 0x9e907c;
    let previous: Point[] | undefined;
    // Hard planes carry a different light value on each side of a shear.
    const rim = (y: number, r: number, tilt: number, color: number, light: number) => {
      const alpha = (y - floor) / (h - floor);
      const ring: Point[] = piers.map(([u, v, k]) =>
        aim(d + u * r + drift * alpha, y + tilt * k + u * 0.136, s + v * r),
      );
      if (previous)
        for (let i = 0; i < count; i++) {
          const j = (i + 1) % count;
          const a = previous[i]!,
            b = previous[j]!,
            c = ring[i]!,
            e = ring[j]!;
          const dx = b[0] - a[0],
            dz = b[2] - a[2];
          const sun = 0.222 * Math.sign(dz - dx) * (dusk ? 0.917 : 1.111);
          const k = shade * light * (0.75 + roll() * 0.197 + sun);
          const flat = (v: Point, bias: number) => p.v(v, color, k * bias);
          p.quad(flat(a, 0.837), flat(b, 0.947), flat(c, 1.053), flat(e, 1.186));
        }
      previous = ring;
      return ring;
    };
    rim(floor - 2.63, 1.379, 0.52, wet, 1);
    rim(floor + 0.279, 1.26, 0.212, wet, 0.975);
    rim(floor + 0.659, 1.173, 0.44, ash, 1.027);
    const layers = Math.max(2, Math.round((h - floor - 1.55) / 1.277));
    for (let j = 1; j <= layers; j++) {
      const f = j / layers;
      const r = 1.142 - f * 0.166 + 0.088 * roll();
      const y = floor + 0.586 + (h - floor - 1.631) * f;
      rim(y - 0.228, r - 0.087, 0.381, ash, 0.871 + 0.172 * f);
      rim(y - 0.118, r, 0.323, wet, 1.131);
      rim(y, r + 0.031, 0.361, lime, 0.871 + 0.426 * f);
    }
    rim(h - 0.482, 0.963, 0.351, lime, 1.021);
    rim(h - 0.227, 0.97, 0.317, dusk ? 0x575047 : 0x485344, 0.99);
    rim(h + 0.013, 0.883, 0.139, dusk ? 0x8e8940 : 0x6f963f, 1.211);
    const last = rim(h + 0.087, 0.663, 0.079, 0x9ca94c, 1.141);
    const c = p.v(aim(d + drift, h + 0.096, s), 0x577237);
    const tops = last.map((x) => p.v(x, 0x829837));
    for (let j = 0; j < count; j++) p.tri(c, tops[j]!, tops[(j + 1) % count]!);
  };
}
export function plantGardens(track: CompiledTrack, group: THREE.Group, leaves: FoliageCardAssets) {
  const petals: Cluster[] = [];
  if (track.biome === 'test_oval') return petals;
  const dusk = track.biome === 'sunset_harbor';
  const crown = new THREE.Group(),
    garden = new THREE.Group();
  garden.name = 'Shore gardens';
  crown.name = 'Blooms';
  const stone = paintedFaces(),
    bark = paintedFaces(),
    tufts = coastModels();
  const roll = createViewRng(5016);
  const grow = (p: Point, w: number, h: number, pink: boolean, dark: boolean) => {
    const mat = pink
      ? dark
        ? leaves.sakuraMat
        : leaves.sakuraBrightMat
      : dark
        ? leaves.forestDeepMat
        : leaves.forestMat;
    const bunch = new THREE.Mesh(leaves.clusterGeo, mat);
    bunch.rotation.set(roll() * 0.277, roll() * tau, 0.391 * roll() - 0.175);
    bunch.position.set(...p);
    bunch.scale.set(1.21 * w, h, w);
    if (pink) petals.push({ p: bunch.position, w, h });
    crown.add(bunch);
  };
  for (const [n, level, size] of dusk ? port : spring) {
    const site = verge(track, Math.abs(n), Math.sign(n)),
      { aim } = site;
    const place = reef(stone, site, dusk, roll);
    const d = 6.417 + roll() * 0.413 + shrineClearance(track, Math.abs(n), Math.sign(n), 6);
    place(d, level, 0, 3.197);
    for (let i = 0; i < 7; i++) {
      const a = 0.326 + (tau * i) / 7;
      const x = d + Math.cos(a) * 2.769,
        z = Math.sin(a) * 3.328;
      const h = level - 0.316 - roll() * 2.651;
      place(x, h, z, 1.415 + roll() * 0.41);
      grow(aim(x, h + 0.174, z), 0.805 + 0.31 * roll(), 0.815, false, i % 2 !== 0);
    }
    if (size) {
      const loc = (u: number, h: number, z = 0) =>
        aim(d + size * (u - 6.33 - 0.151 * h), level + size * h - 0.372, size * (z + 0.195 * h));
      plantTrees(bark, dusk, roll, (p, w, h, pink, t) => grow(p, w * size, h * size, pink, t))(
        loc,
        true,
      );
    }
    for (let i = 0; i < 16; i++) {
      const theta = (tau * i) / 16;
      const x = d + 1.688 * Math.cos(theta),
        z = 1.73 * Math.sin(theta);
      const seed = aim(x, level + 0.21 * Math.cos(theta), z);
      grow(seed, 0.66 + roll() * 0.376, 0.492 + roll() * 0.344, false, i % 2 !== 0);
      for (let j = -1; j <= 1; j++) {
        const fore = aim(x + 0.138, level - 0.451, z + 0.156 * j);
        const tip = aim(x + roll() * 0.41, level + 0.728 + 0.401 * roll(), z + 0.406 * j);
        tufts.span(fore, tip, 0.036, 0x7f9f40);
        tufts.turret(tip, [0.14, 0.103, 0.136], i % 3 === 0 ? 0xff984e : 0xfbf2c8);
      }
    }
  }
  stone.install(garden);
  bark.install(garden);
  tufts.install(garden);
  garden.traverse((o) => {
    if (o instanceof THREE.Mesh) o.layers.enable(FURNITURE_LAYER);
  });
  garden.add(crown);
  group.add(garden);
  return petals;
}
