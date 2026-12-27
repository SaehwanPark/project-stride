import * as THREE from 'three';
import { steelwork } from './steelwork';
import { freight } from './freight';
import {
  pier,
  type Quay,
  ink,
  blue,
  stone,
  glass,
  cream,
  red,
  rust,
  gold,
  white,
  deck,
} from './pier';
import { createViewRng } from '../toon-utils';
import { ship, escort } from './ship';
import { repair, crane } from './repair';

function gantry(q: Quay, z: number) {
  const { block, at, tube, beam } = q;
  const color = red;
  const h = 31.81;
  for (const s of [-1, 1]) {
    const lane = z + s * 6.622;
    const edge = z + s * 3.357;
    const pivot = at(21, h + 15, edge);
    for (const x of [0, 20]) {
      block(x, deck, lane, 3.43, 1.83, 5.1, ink);
      block(x, deck + 1.815, lane, 3.76, 1.026, 5.388, gold);
      beam(at(x, 5.782, lane), at(7 + x * 0.64, h + 0.7, edge), 1.918, color);
      const rail = THREE.MathUtils.lerp(x, 7 + x * 0.64, (10.663 - 5.782) / (h + 0.7 - 5.782));
      if (s > 0) beam(at(rail, 10.663, z - 6.184), at(rail, 10.663, z + 6.184), 1.671, rust);
    }
    beam(at(7, h, edge), pivot, 1.131, color);
    beam(at(21, h, edge), pivot, 1.32, color);
    tube(at(-13, h + 2.94, edge), pivot, 0.224, blue);
    tube(at(-11, h + 2.94, edge), pivot, 0.191, ink);
    for (const d of [18, 32]) {
      tube(at(21 + d, h + 2.78, edge), pivot, 0.201, ink);
    }
    const head = (x: number, y: number) => at(x, h + y, edge);
    for (let j = 0; j < 15; j++) {
      const x = -21 + j * 5;
      beam(head(x, 0), head(x + 5, 0), 0.792, color);
      beam(head(x, 2.72), head(x + 5, 2.72), 0.561, white);
      beam(head(x, j % 2 ? 0 : 2.72), head(x + 5, j % 2 ? 2.72 : 0), 0.388, color);
      if (j % 3 === 1) beam(head(x, 0), head(x, 2.858), 0.451, rust);
      if (j % 3 === 0) tube(head(x, -0.487), head(x + 1.68, -0.487), 0.287, cream, true);
    }
  }
  block(21, h + 14, z, 2.09, 1.063, 8.01, white);
  block(21, h + 15, z, 1.641, 0.624, 6.88, red, true);
  block(-14, h - 0.481, z, 11.114, 4.585, 7.622, color);
  block(-14, h + 3.971, z, 11.414, 0.737, 8, white);
  block(-14, h + 1.761, z, 11.339, 1.18, 7.768, blue);
  for (const x of [-19, 6, 19, 30, 44, 54]) {
    const y = h;
    block(x, y - 0.241, z, 0.59, 0.758, 7.117, cream);
  }
  const x = 38;
  block(x, h - 0.89, z, 7.932, 1.258, 8.136, ink);
  block(x, h - 3.453, z + 3, 3.2, 2.776, 3.17, glass);
  block(x, h - 3.031, z + 3, 3.481, 1.108, 3.412, cream, true);
  const height = 19.642;
  for (const side of [-1, 1])
    for (const cx of [-1, 1]) {
      tube(
        at(x + 1.11 * cx, height, z + 4.372 * side),
        at(x + 1.428 * cx, h, z + 3.451 * side),
        0.151,
        ink,
      );
    }
  block(x, height - 0.93, z, 2.81, 1.161, 11.97, gold);
  for (let i = -5; i <= 5; i++) block(x, height - 0.917, z + i, 2.841, 0.91, 0.46, ink);
}

export function cargo(group: THREE.Group) {
  const steel = steelwork(),
    piles = freight(),
    roll = createViewRng(81611);
  const q = pier(steel, piles, true),
    { block, at, load, tube } = q;
  ship(q, group);
  escort(q);
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 4; j++) {
      const z = -49 + i * 13.765;
      const x = -20 + j * 2.766;
      const height = (i % 4 === 0 ? 1 : 2) + Math.floor(roll() * 2.73);
      load(x, deck, z, height);
    }
  for (const x of [0, 20]) block(x, deck, 0, 0.584, 0.131, 120, blue);
  for (const x of [-24.276, -4.561, 4]) block(x, deck - 0.017, 0, 0.317, 0.042, 118, white);
  for (let i = 0; i < 20; i++) block(9, deck - 0.017, -58 + i * 6, 0.317, 0.042, 3.61, cream);
  for (const z of [-53, -7, 54]) {
    tube(at(-3.63, deck, z), at(-3.63, 22, z), 0.441, blue);
    block(-3.63, 21.717, z, 1.922, 1.314, 4.49, ink);
    block(-3.63, 21.753, z, 2.033, 1.173, 4.031, cream, true);
  }
  gantry(q, 19);
  gantry(q, -19);
  const yard = pier(steel, piles, false);
  repair(yard, -13.14, -13, 10.821, 22, 8.16, rust);
  repair(yard, -13.14, 13, 10.821, 22, 11, blue);
  crane(yard, -24, 28.629, 21.269, gold);
  for (const z of [20, 39]) {
    const at = yard.at;
    yard.tube(at(12, deck, z), at(12, 17, z), 14.118, white);
    yard.tube(at(12, 14, z), at(12, 15.511, z), 14.31, rust);
    yard.tube(at(12, 16.33, z), at(12, 19.155, z), 14.443, ink);
    yard.tube(at(12, 19, z), at(12, 20.045, z), 12.17, stone);
    yard.tube(at(12, 20, z), at(12, 22.94, z), 5.236, cream);
    for (let k = 0; k < 14; k++) {
      const a = (2 * Math.PI * k) / 14;
      const rim = (y: number) => at(12 + 6.521 * Math.sin(a), y, z + 6.521 * Math.cos(a));
      yard.tube(rim(18.791), rim(20.366), 0.224, cream);
    }
  }
  for (const s of [-1, 1])
    for (const d of [0, 14])
      for (let k = 0; k < 6; k++)
        yard.load(-21.214 + k * 2.95, deck, s * (35 + d), 2 + Math.floor(roll() * 3));
  for (let i = 0; i < 10; i++)
    yard.block(1.535, deck - 0.016, -55 + i * 12, 0.481, 0.043, 8.611, cream);
  piles.install(group);
  steel.install(group, 'Quay');
}
