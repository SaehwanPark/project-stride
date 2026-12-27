import type { Props, Point } from './coast-models';
import { rimPoints, type Paint } from './painted-faces';
import { MathUtils } from 'three';

export type Monument = 'lighthouse' | 'pagoda';
type Height = (u: number, v: number) => number;
type Court = { x: number; z: number; y: number; w: number; a: number; theme: 0 | 1 | 2 };
const housePaint = (t: number) => (t < 1 / 3 ? 0 : t < 2 / 3 ? 1 : 2);
export const planLots = (
  width: number,
  depth: number,
  raw: Height,
  count: number,
  roll: () => number,
  monument: Monument | undefined,
  azimuth: number,
) => {
  const lots: Court[] = [];
  const stride = Math.PI * 2 * 0.382;
  for (let j = 0; j < count * 4; j++) {
    const u = azimuth + j * stride;
    const radius = 0.412 + roll() * 0.391;
    const x = width * radius * Math.cos(u),
      z = depth * radius * Math.sin(u);
    const w = 2.8 + roll() * 1.386;
    const a = Math.round(2 * (Math.PI / 2 - u)) * 0.5;
    const y = raw(x / width, z / depth);
    if (y < 0.221 || Math.hypot(x, z) < (monument ? 28 : 13)) continue;
    if (lots.some((l) => Math.hypot(l.x - x, l.z - z) < (l.w + w) * 1.65 + 7.8)) continue;
    if (
      Math.abs(raw((x + 6) / width, z / depth) - y) +
        Math.abs(raw(x / width, (z + 6) / depth) - y) >
      8
    )
      continue;
    lots.push({ x, z, w, a, y: y + 0.226, theme: housePaint(roll()) });
    if (lots.length === count) break;
  }
  const top = raw(0, 0);
  const grade = (u: number, v: number) => {
    const x = u * width,
      z = v * depth;
    const y = raw(u, v);
    const around = monument === 'lighthouse' ? 10 : 18;
    if (monument && Math.hypot(x, z) < around + 3.66)
      return MathUtils.lerp(top, y, MathUtils.smoothstep(Math.hypot(x, z), around, around + 3.66));
    // The plot must include at least one full grid diagonal outside all four corners.
    let near = Infinity,
      level = y;
    for (const home of lots) {
      const margin = Math.hypot(x - home.x, z - home.z) - 1.51 * home.w;
      if (margin < near) {
        near = margin;
        level = home.y;
      }
    }
    return MathUtils.lerp(level, y, MathUtils.smoothstep(near, 3.24, 8.774));
  };
  return { lots, grade };
};

export const lodge = (s: Paint, b: Props, x0: number, z0: number, lot: Court) => {
  const { x, y, z, w, a, theme } = lot;
  const at = (u: number, h: number, v: number): Point => [
    x0 + x + Math.cos(a) * u + Math.sin(a) * v,
    y + h,
    z0 + z - Math.sin(a) * u + Math.cos(a) * v,
  ];
  const place = (u: number, h: number, v: number, dx: number, dy: number, dz: number, c: number) =>
    b.box(at(u, h, v), [dx, dy, dz], c, a);
  const plaster = ([0xefe6ce, 0xfff4e4, 0xffdeb4] as const)[theme];
  const wood = 0x5d3337;
  const roof = ([0x12355e, 0x316e89, 0x913429] as const)[theme];
  const tall = theme === 1 ? 1 : 2;
  const level = 2.83;
  const height = level * tall;
  place(0, -0.087, 0, 2.23 * w, 0.783, 1.981 * w, 0x5e6b69);
  place(0, 0.33, 0, 2.31 * w, 0.226, 2 * w, 0xb9ae97);
  place(0, height * 0.5 + 0.35, 0, 2 * w, height, 1.54 * w, plaster);
  for (let j = 0; j < tall; j++) {
    const h = 0.37 + j * level;
    place(0, h + 1.46, 0, 2.036 * w, 1.29, 1.594 * w, 0x293545);
    for (let k = -2; k <= 2; k++) {
      place(w * k * 0.472, h + 1.35, 0, 0.19, level, 1.633 * w, wood);
      place(0, h + 1.29, w * k * 0.361, w * 2.086, level, 0.16, plaster);
    }
    place(0, h + 0.583, 0, 2.08 * w, 0.225, w * 1.673, wood);
    place(0, h + 2.276, 0, 2.14 * w, 0.194, w * 1.69, wood);
    if (j === 0 && tall === 2) place(0, h + 2.77, 0, w * 2.286, 0.236, w * 1.861, roof);
  }
  const yRoof = height + 0.31;
  place(0, yRoof, 0, 2.41 * w, 0.34, w * 1.93, wood);
  let previous = -1;
  for (const [amount, h, depth] of [
    [1.23, 0.01, 0.979],
    [1.25, 0.251, 0.997],
    [1.093, 1.145, 0.294],
    [1.146, 1.746, 0.01],
  ] as const) {
    const corners = rimPoints(6, (u, v) => {
      const across = amount * u;
      return at(across * w, yRoof + h + across * across * 0.195, depth * v * w);
    });
    previous = s.band(
      corners,
      (index) => (index < 6 || (index >= 12 && index < 18) ? wood : roof),
      previous,
    );
  }
  place(0, yRoof + 1.916, 0, w * 2.381, 0.285, 0.379, roof);
  if (theme === 1) place(0.627 * w, yRoof + 1.63, -w * 0.39, 0.914, 1.934, 0.894, wood);
  if (theme === 2) place(-0.331 * w, 2.8, 0.929 * w, 0.978 * w, 0.32, 0.61 * w, 0xf3541e);
};
