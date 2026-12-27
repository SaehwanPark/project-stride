import * as THREE from 'three';
import type { CompiledTrack } from '@sim/track-math';
import { paintedFaces } from '../coast/painted-faces';
import { coastModels, type Point } from '../coast/coast-models';
import { createViewRng } from '../toon-utils';
import type { FoliageCardAssets } from '../foliage-cards';
import type { Crown } from './leaf-light';
import { cherryBark } from './bark';
import { plantTrees } from './orchard-tree';
import { arches } from './vault';
import { verge, orchardLimits } from './verge';

const mix = THREE.MathUtils.lerp;
const tau = Math.PI * 2;

export const growWood = (track: CompiledTrack, group: THREE.Group, assets: FoliageCardAssets) => {
  const canopy: Crown[] = [];
  if (!track.tunnels.length) return canopy;
  const p = paintedFaces(),
    rail = coastModels(),
    trees = paintedFaces();
  const dusk = track.biome === 'sunset_harbor';
  const roll = createViewRng(5519);
  const crown = (pos: Point, w: number, h: number, pink: boolean, deep: boolean, dice = roll) => {
    const mat = pink
      ? deep
        ? assets.sakuraMat
        : assets.sakuraBrightMat
      : deep
        ? assets.forestDeepMat
        : assets.forestMat;
    const mesh = new THREE.Mesh(assets.clusterGeo, mat);
    mesh.position.set(...pos);
    mesh.scale.set(w, h, w * (1.18 + 0.33 * dice()));
    mesh.rotation.set(0.236 * (dice() - 0.5), dice() * tau, 0.414 * (dice() - 0.5), 'YXZ');
    if (w > 1.615) canopy.push({ position: mesh.position, radius: w });
    group.add(mesh);
  };
  const tree = plantTrees(trees, dusk, roll, crown);
  for (const tunnel of track.tunnels) {
    const n = Math.ceil((track.totalLength * (tunnel.endT - tunnel.startT)) / 21);
    const { from, to } = orchardLimits(tunnel);
    const span = track.totalLength * (to - from);
    for (const side of [-1, 1]) {
      arches(track, { from, to, n }, side, p, rail, dusk);
      const offset = side > 0 ? 0.43 : 2.986;
      for (let s = 3.99 + roll() * 2; s < span - 4.57; s += 4.731 + roll() * 3.178) {
        const { aim } = verge(track, mix(from, to, s / span), side);
        const bloom = Math.sin(offset + ((tau * s) / span) * 1.151) > 0.177 && roll() > 0.148;
        tree(aim, bloom);
      }
      for (let s = 2.77; s < span - 2.77; s += 1.796) {
        const { aim } = verge(track, mix(from, to, s / span), side);
        const near = 0.658 + 0.24 * roll();
        crown(aim(2.931, 0.195), near * 0.868, near * 0.791, false, true);
        crown(aim(10.916, 0.917), 1.436, 1 + roll() * 0.533, false, roll() < 0.287);
        if (s > 2.94 && s < span - 3.77) {
          const stripe = Math.sin(s * 0.218 + side);
          const seed = aim(3.322, 0.044);
          for (let k = 0; k < 4; k++) {
            const a = (roll() - 0.5) * 0.714;
            const tip: Point = [
              seed[0] + a,
              seed[1] + 0.693 + 0.15 * roll(),
              seed[2] + roll() - 0.5,
            ];
            rail.span(seed, tip, 0.022, 0x637e37);
            rail.turret(
              tip,
              [0.124, 0.131, 0.124],
              stripe > 0.38 ? 0xffbfb5 : stripe < -0.73 ? 0xffffaa : 0x8ec8de,
            );
          }
        }
      }
    }
  }
  p.install(group);
  trees.install(group, cherryBark());
  rail.install(group);
  return canopy;
};
