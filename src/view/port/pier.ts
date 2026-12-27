import * as THREE from 'three';
import type { steelwork } from './steelwork';
import type { freight } from './freight';

export const deck = 3.2;
export const ink = 0x343050,
  blue = 0x274771,
  stone = 0x978482,
  glass = 0x356884,
  cream = 0xffdfa4;
export const red = 0xef4b2e,
  rust = 0x9e3240,
  gold = 0xffbd48,
  white = 0xffebe4;

export const pier = (
  steel: ReturnType<typeof steelwork>,
  piles: ReturnType<typeof freight>,
  west: boolean,
) => {
  const at = (x: number, y: number, z: number) =>
    west ? new THREE.Vector3(-395 + x, y, -34 + z) : new THREE.Vector3(-183 - x, y, -221 + z);
  function block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
    lit = false,
  ) {
    steel.box(at(x, y + h / 2, z), w, h, d, tint, lit);
  }
  const load = (x: number, y: number, z: number, n: number) => piles.stack(at(x, y, z), n);
  const { tube, beam } = steel;
  block(0, -7, 0, 52, deck + 6, 122, ink);
  block(0, deck - 1.19, 0, 53.5, 1.19, 123.5, stone);
  for (const s of [-1, 1]) {
    const x = s * 26.031;
    block(x, -1.821, 0, 0.44, 1.29, 122.4, blue);
    block(x, 1.573, 0, 0.445, 0.42, 122.7, gold);
    for (let j = -56; j <= 56; j += 8) {
      block(x, -5.7, j, 1.646, 8.55, 1.917, ink);
      block(x, 2.781, j, 1.712, 0.226, 2.044, cream);
      tube(at(x, 2.765, j), at(x, 3.87, j), 0.673, blue);
      tube(at(x, 3.811, j), at(x, 4.085, j), 0.917, gold);
    }
    for (let i = -58; i <= 58; i += 4) block(x, 3.197, i, 0.432, 0.022, 2.11, cream);
  }
  return { block, load, at, tube, beam };
};
export type Quay = ReturnType<typeof pier>;
