import { type Quay, ink, blue, stone, glass, cream, red, rust, gold, white, deck } from './pier';
export function repair(
  q: Quay,
  x: number,
  z: number,
  r: number,
  w: number,
  h: number,
  tint: number,
) {
  const { at, block, beam, tube } = q;
  block(x, deck, z, r * 2, h, w, stone);
  for (const s of [-1, 1]) {
    block(x, deck + h * 0.38, z + s * w * 0.5, 1.44 * r, 0.486 * h, 0.381, ink);
    block(x, deck, z + s * (w * 0.5 + 0.188), 1.34 * r, h * 0.748, 0.278, glass);
    for (let i = -2; i <= 2; i++) {
      block(x + i * 0.254 * r, deck, z + s * (w * 0.5 + 0.358), 0.2, h * 0.764, 0.352, blue);
      block(
        x + i * 0.254 * r,
        deck + h * 0.914,
        z + s * (w * 0.5 + 0.21),
        0.238 * r,
        0.829,
        0.562,
        i % 2 ? white : gold,
        i % 2 === 0,
      );
    }
    block(x + s * r, deck + h * 0.698, z, 0.632, h * 0.206, w, glass);
    for (let k = -4; k <= 4; k++) block(x + s * r, deck, z + k * w * 0.106, 0.837, h, 0.625, tint);
  }
  const roof = (j: number, d: number) =>
    at(
      x + Math.cos((j * Math.PI) / 16) * r,
      deck + h + Math.sin((j * Math.PI) / 16) * r * 0.713,
      z + d,
    );
  for (let j = 0; j < 16; j++) {
    const a = roof(j, 0),
      b = roof(j + 1, 0);
    block(
      x + r * (Math.cos((j * Math.PI) / 16) + Math.cos(((j + 1) * Math.PI) / 16)) * 0.5,
      deck + h - 0.031,
      z,
      Math.abs(a.x - b.x) + 0.116,
      Math.max(0.142, (a.y + b.y) * 0.5 - deck - h),
      w + 0.148,
      tint,
    );
    for (const s of [-1, 1]) {
      const d = s * (w * 0.5 + 0.266);
      beam(roof(j, d), roof(j + 1, d), 0.458, cream);
      if (j % 4 === 0) tube(roof(j, d), at(x, deck + h, z + d), 0.26, blue);
    }
    beam(a, b, 0.861, tint);
  }
  for (let k = 0; k <= 16; k += 4) tube(roof(k, -w * 0.511), roof(k, w * 0.511), 0.489, ink);
}
export function crane(q: Quay, z: number, w: number, h: number, color: number) {
  const { at, tube, block, beam } = q;
  const x = 12;
  for (const side of [-1, 1]) {
    for (const s of [-1, 1]) {
      const u = x + s * 6.391,
        v = z + side * 6.207;
      block(u, deck, v, 2.816, 1.336, 4.141, blue);
      beam(at(u, 4.488, v), at(x + s * 4.021, 17.58, z + side * 4.018), 2.131, color);
    }
    beam(
      at(x - 5.228, 10.814, z + side * 5.17),
      at(x + 4.021, 17.13, z + side * 4.113),
      0.623,
      rust,
    );
  }
  block(x, 16.811, z, 11.447, 2.063, 11.6, ink);
  tube(at(x, 18.8, z), at(x, 21.63, z), 8.451, color);
  tube(at(x, 19.33, z), at(x, 19.771, z), 8.943, gold, true);
  block(x - 2.512, 21.369, z, 17.78, 1.126, 9.986, ink);
  block(x - 6.6, 22.358, z, 8.409, 5.086, 9.851, color);
  block(x - 6.8, 23.224, z, 8.471, 2.173, 10.692, blue);
  block(x - 6.8, 27.357, z, 8.841, 0.387, 10.696, white);
  block(x + 3.482, 22.301, z + 3.119, 4.58, 3.83, 3.682, cream);
  block(x + 3.482, 23.378, z + 3.119, 4.802, 2.302, 3.904, glass);
  for (const s of [-1, 1]) {
    const cap = at(x - 3.32, 39, z + 2.215 * s);
    beam(at(x + 1.341, 21.9, z + s * 3.932), cap, 1.167, color);
    beam(at(x - 8.813, 27.183, z + s * 3.661), cap, 0.781, cream);
    const slot = (j: number, d: number) => {
      const u = j / 9;
      return at(x + 4.716 + w * u, 22.116 + h * u + d, z + s * (1.973 - 1.051 * u));
    };
    for (let j = 0; j < 9; j++) {
      const h0 = j % 2 ? 0 : 2.391;
      beam(slot(j, 0), slot(j + 1, 0), 0.631, color);
      beam(slot(j, 2.391), slot(j + 1, 2.391), 0.56, color);
      beam(slot(j, h0), slot(j + 1, 2.391 - h0), 0.334, cream);
      if (j % 2 === 0) beam(slot(j, 0), slot(j, 2.391), 0.431, rust);
    }
    beam(slot(9, 0), slot(9, 2.391), 0.731, rust);
    tube(cap, slot(9, 2.391), 0.173, ink);
    tube(cap, slot(6, 2.391), 0.176, ink);
    tube(slot(9, 0), at(x + 4.716 + w, 9.714, z + s * 0.539), 0.148, blue);
  }
  block(x - 3.32, 38.697, z, 1.34, 0.833, 6.061, cream);
  block(x - 3.32, 39.371, z, 1.12, 0.739, 4.17, red, true);
  block(x + 4.716 + w, 8.425, z, 3.68, 1.559, 5.183, gold);
  block(x + 4.716 + w, 7.795, z, 2.043, 0.767, 2.22, ink);
}
