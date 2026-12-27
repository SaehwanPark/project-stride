import type * as THREE from 'three';
import { paintedFaces } from '../coast/painted-faces';
import { type Quay, ink, red, rust, gold, blue, white, cream, glass } from './pier';
import type { Point } from '../coast/coast-models';

// Waterline at -3.8 m. The breast lines run from the corners of the forecastle to the bollards.
export function ship(q: Quay, group: THREE.Group) {
  const { block, load, at, tube, beam } = q;
  const x = 38;
  const hull = paintedFaces();
  const stations = [
    [-1, -41],
    [-0.91, -47],
    [-0.69, -50],
    [0, -51.1],
    [0.69, -50],
    [0.91, -47],
    [1, -41],
    [1, 32],
    [0.98, 38],
    [0.82, 43],
    [0.571, 48],
    [0.23, 52],
    [0, 53.5],
    [-0.23, 52],
    [-0.571, 48],
    [-0.82, 43],
    [-0.98, 38],
    [-1, 32],
  ] as const;
  let prev = -1;
  for (const [y, w, l, tint] of [
    [-8, 6.54, 0.899, rust],
    [-3.284, 8.431, 0.959, red],
    [-2.558, 8.56, 0.967, ink],
    [2.214, 8.77, 0.994, blue],
    [3.739, 8.78, 0.998, white],
    [4.041, 8.83, 1, red],
  ] as const) {
    const ring = stations.map(([u, z]): Point => {
      const v = at(x + u * w, y, z * l);
      return [v.x, v.y, v.z];
    });
    prev = hull.band(ring, () => tint, prev);
    if (y === 4.041 || y === -8) {
      const center = hull.v(at(x, y, 0).toArray(), y > 0 ? 0x6e5255 : ink, 1);
      for (let j = 0; j < ring.length; j++)
        hull.tri(center, prev + j, prev + ((j + 1) % ring.length));
    }
  }
  hull.install(group);
  // Open the upper edge of the hull with a scupper line and corner ladders.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 20; i++) {
      const z = -37.9 + i * 3.435;
      block(x + 8.731 * s, 2.717, z, 0.281, 0.473, 0.91, ink);
      if (i % 4 === 0) block(x + 8.713 * s, 1.7, z, 0.251, 0.319, 2.013, cream);
      if (i % 2) tube(at(x + s * 8.23, 3.966, z), at(x + s * 8.23, 5.774, z), 0.17, cream);
    }
    beam(at(x + s * 8.23, 5.659, -38), at(x + s * 8.23, 5.659, 31.136), 0.177, white);
    for (let i = 0; i < 5; i++) {
      const z = -37.941 + 1.935 * i;
      block(x + 8.036 * s, 16.177, z, 0.33, 0.969, 1.42, i % 2 === 0 ? gold : ink, i === 2);
      for (let j = 0; j < 3; j++) {
        block(x + 7.216 * s, 7.194 + j * 2.212, z, 0.266, 0.437, 1.278, j === 0 ? cream : 0x61b1af);
      }
    }
    block(x + s * 3.496, 8.418, -43.26, 0.431, 1.368, 2.227, cream);
    block(x + s * 2.235, 12.593, -43.26, 1.46, 3.054, 3.94, ink);
  }
  for (let i = 0; i < 5; i++) {
    const u = x - 5.827 + 2.914 * i;
    block(u, 16.183, -39.09, 2.456, 0.881, 0.399, i === 4 || i === 3 ? gold : cream, i === 4);
    for (let j = 0; j < 2; j++) block(u, 7.26 + j * 2.193, -39.616, 1.741, 0.426, 0.195, cream);
  }
  block(x, 8.49, -46.238, 4.722, 1.835, 0.23, cream);
  block(x, 9.073, -46.372, 2.723, 0.548, 0.122, rust);
  for (let i = 0; i < 5; i++)
    for (let j = -2; j <= 2; j++) {
      load(x + j * 2.711, 4.041, -20 + i * 13.126, i === 4 ? 2 : i === 3 || j === 0 ? 4 : 3);
    }
  for (const side of [-1, 1]) {
    const z = side * 39.084;
    tube(at(26.031, 3.794, side * 48), at(x - 7.566, 4.548, z), 0.181, ink);
    tube(at(x - 7.566, 4, z), at(x - 7.566, 4.84, z), 0.84, gold);
    block(x + side * 7.321, 4.039, -2, 0.53, 1.71, 70, rust);
    block(x + side * 7.321, 5.733, -2, 0.567, 0.157, 70, cream);
  }
  block(x, 4, -34, 13.83, 10.38, 10.84, white);
  for (let j = 0; j < 3; j++) {
    const h = 7.06 + j * 2.212;
    block(x, h, -34, 14.322, 0.663, 11.233, glass);
    block(x, h + 1, -34, 14.45, 0.202, 11.45, cream);
  }
  block(x, 14.174, -34, 17.97, 1.32, 10.94, cream);
  block(x, 15.488, -34, 16.06, 2.15, 10.09, glass);
  for (let j = -3; j <= 3; j++) block(x + 2.344 * j, 16, -29, 1.79, 0.697, 0.35, gold, j % 2 === 0);
  block(x, 17.599, -34, 17.915, 0.628, 10.875, white);
  tube(at(x, 18.1, -34), at(x, 27, -34), 0.392, white);
  beam(at(x - 3.14, 24, -34), at(x + 3.14, 24, -34), 0.33, white);
  tube(at(x, 26.91, -34), at(x, 27.749, -34), 0.586, red, true);
  block(x, 4, -43.048, 6.936, 7.606, 6.251, red);
  block(x, 11.524, -43.048, 6.993, 2.106, 6.44, ink);
  block(x, 4, 44.713, 3.84, 2.339, 4.782, cream);
  tube(at(x, 6, 44.713), at(x, 13.722, 44.713), 0.33, white);
  tube(at(x, 13.44, 44.713), at(x, 14.013, 44.713), 0.603, cream, true);
}

export function escort(q: Quay) {
  const { at, tube, beam, block } = q;
  const x = 54.33,
    z = -19.3;
  for (const [y, h, w, d, c] of [
    [-6, 2.796, 4.493, 15, red],
    [-3.32, 1.416, 5.043, 16.82, blue],
    [-1.98, 0.432, 5.18, 17.028, cream],
    [-1.66, 1.89, 4.868, 16.113, ink],
  ] as const) {
    block(x, y, z, w, h, d, c);
    tube(at(x, y, z + d * 0.494), at(x, y + h, z + d * 0.494), w, c);
  }
  block(x, 0.178, z + 2.9, 4.241, 1.87, 7.529, red);
  block(x, 1.992, z + 2.377, 4.451, 1.427, 5.811, cream);
  block(x, 3.295, z + 2.377, 4.571, 1.136, 5.996, glass);
  block(x, 4.407, z + 2.377, 4.99, 0.43, 6.228, cream);
  for (const s of [-1, 1]) {
    for (const j of [0, 2, 4])
      block(x + s * 2.271, 3.497, z + 0.29 + j, 0.163, 0.607, 1.391, gold, j === 0);
    tube(at(x + 1.3 * s, 0.07, z - 3.18), at(x + 1.36 * s, 4.76, z - 3.581), 1.066, red);
    tube(at(x + 1.36 * s, 4.359, z - 3.555), at(x + 1.39 * s, 5.06, z - 3.701), 1.121, ink);
    for (let j = -6; j <= 6; j += 3)
      tube(at(x + s * 2.241, -0.682, z + j), at(x + s * 2.942, -0.682, z + j), 1.893, ink);
    tube(at(x - 1.744, 0.12, z + s * 6), at(45.14, 4.64, z + s * 12), 0.169, blue);
  }
  tube(at(x, 4.77, z + 2.377), at(x, 9.162, z + 2.377), 0.234, cream);
  beam(at(x - 1.492, 7.231, z + 2.377), at(x + 1.492, 7.231, z + 2.377), 0.201, cream);
  tube(at(x, 9.09, z + 2.377), at(x, 9.67, z + 2.377), 0.634, gold, true);
}
