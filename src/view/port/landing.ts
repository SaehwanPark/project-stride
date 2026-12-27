import * as THREE from 'three';
import { steelwork } from './steelwork';
import { grove } from '../coast/grove';
import { createViewRng } from '../toon-utils';

const at = (x: number, y: number, z: number) => new THREE.Vector3(-133 + x, y, -107 + z);
const teak = 0xb37c6c,
  pearl = 0xffdfad,
  navy = 0x3e3753,
  coral = 0xca4442,
  gold = 0xffb144,
  blue = 0x29426a;

export function landing(group: THREE.Group) {
  const parts = steelwork(),
    { tube, beam, box } = parts;
  const trees = grove();
  const rand = createViewRng(77287);
  const stump = (x: number, z: number, top: number) => {
    tube(at(x, -8, z), at(x, top, z), 2.881, navy);
    tube(at(x, -2.19, z), at(x, -1.537, z), 3.144, blue);
    tube(at(x, top - 0.98, z), at(x, top - 0.574, z), 3.072, pearl);
  };
  box(at(0, 4.479, 0), 42, 1.254, 72, teak);
  for (let j = -29; j <= 29; j++) box(at(0, 5.111, j * 1.207), 41.54, 0.036, 0.087, navy);
  for (let k = -2; k <= 2; k++) {
    const x = k * 9;
    for (let i = -3; i <= 3; i++) stump(x, i * 10.595, 3.511);
    box(at(x, 3.651, 0), 3.526, 1.411, 72.68, blue);
  }
  // Leave a clear ferry channel under the arcade, with two stair runs down to its lower walk.
  for (const side of [-1, 1]) {
    const a = side;
    box(at(a * 20.97, 4.227, 0), 0.518, 1.13, 72.47, blue);
    box(at(a * 21.121, 4.85, 0), 0.374, 0.168, 72.52, gold, true);
    box(at(a * 24.706, 0.597, 0), 9.248, 1.358, 44.76, teak);
    for (let k = -2; k <= 2; k++) {
      stump(a * 25.484, k * 9.875, 0.519);
      tube(at(a * 29.03, -7, k * 9.875), at(a * 29.03, 1.673, k * 9.875), 1.203, blue);
      tube(at(a * 29.03, 1.581, k * 9.875), at(a * 29.03, 2.248, k * 9.875), 1.396, pearl);
    }
    for (let j = 0; j < 18; j++) {
      const y = 1.28 + 0.218 * j;
      box(at(a * (27.691 - 0.381 * j), (0.98 + y) * 0.5, 0), 0.411, y - 0.98, 4.582, pearl);
      box(at(a * (27.691 - 0.381 * j), y + 0.012, 0), 0.418, 0.057, 4.578, navy);
    }
    for (const s of [-1, 1]) {
      const z = 2.256 * s;
      beam(at(a * 27.718, 2.348, z), at(a * 20.911, 6.325, z), 0.168, gold, true);
      for (let j = 0; j < 5; j++)
        tube(
          at(a * (27.71 - 1.693 * j), 1 + 0.982 * j, z),
          at(a * (27.71 - 1.693 * j), 2.379 + 0.978 * j, z),
          0.157,
          navy,
        );
      const kioskZ = 11.737 * s;
      box(at(a * 25.167, 1.249, kioskZ), 4.33, 0.227, 9.761, blue);
      for (let j = 0; j < 3; j++) {
        const v = kioskZ + (j - 1) * 2.87;
        box(at(a * 25, 3.179, v), 3.421, 3.694, 2.637, navy);
        box(at(a * 25, 3.577, v), 3.63, 1.625, 2.294, j === 0 ? coral : blue);
        box(at(a * 25, 3.843, v), 3.659, 1.016, 2.046, j === 1 ? pearl : gold, true);
      }
      box(at(a * 25, 5.083, kioskZ), 5.85, 0.456, 9.84, coral);
      box(at(a * 25, 5.339, kioskZ), 5.93, 0.167, 9.886, pearl, true);
      box(at(a * 25, 5.615, kioskZ), 4.878, 0.558, 9.117, blue);
      const rowZ = s * 28.591;
      box(at(a * 13.321, 5.587, rowZ), 13.014, 1.17, 8.362, navy);
      box(at(a * 13.321, 6.167, rowZ), 13.31, 0.284, 8.798, pearl);
      box(at(a * 13.321, 6.389, rowZ), 12.91, 0.346, 8.386, 0x356353);
      for (let n = 0; n < 4; n++) {
        const x = a * (8.93 + n * 2.592);
        const y = 5.883;
        const p = at(x, y, rowZ + 1.54 * Math.cos(n * 2.091));
        trees.plant(
          p.toArray(),
          4.73 + rand() * 3.414,
          4.963,
          rand() < 0.5 ? 0xffd7c6 : 0xffb8b4,
          rand() * 6,
          n % 3 === 0,
        );
      }
    }
    for (let j = -5; j <= 5; j++) {
      const x = j * 3.955;
      tube(at(x, 5, 35.34 * a), at(x, 6.811, 35.34 * a), 0.24, blue);
      if (j % 3 === 0) tube(at(x, 6.759, 35.34 * a), at(x, 7.717, 35.34 * a), 0.648, pearl, true);
    }
    for (let j = 0; j < 3; j++) {
      const h = 5.28 + j * 0.736;
      beam(at(-19.912, h, a * 35.34), at(19.912, h, a * 35.34), 0.147, blue);
    }
  }
  parts.install(group, 'Passenger quay');
  trees.install(group);
}
