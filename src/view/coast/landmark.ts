import type { Props, Point } from './coast-models';
import { rimPoints, type Paint } from './painted-faces';
const tau = 2 * Math.PI;

export const lighthouse = (paint: Paint, props: Props, x: number, y: number, z: number) => {
  const white = 0xfffbea,
    red = 0xff4533,
    navy = 0x243752;
  const pillar = (at: number, r: number, tint: number) => {
    const row: Point[] = Array.from({ length: 24 }, (_, i) => [
      x + Math.cos((i * tau) / 24) * r,
      y + at,
      z + Math.sin((i * tau) / 24) * r,
    ]);
    return (last = -1) => paint.band(row, () => tint, last);
  };
  let level = -1;
  for (const [at, radius, color] of [
    [-9, 6, navy],
    [0.7, 6, navy],
    [1, 5, white],
    [2, 5, white],
    [2.2, 4.25, white],
    [9, 3.69, white],
    [9.02, 3.69, red],
    [14.57, 3.37, red],
    [14.58, 3.37, white],
    [19.8, 3.06, white],
    [20, 3.38, navy],
    [21, 4.49, navy],
    [21.4, 4.64, white],
    [21.91, 4.64, white],
    [21.93, 2.52, navy],
    [22.61, 2.45, navy],
    [22.62, 2.45, 0xffd66d],
    [25.28, 2.46, 0xffefb9],
    [25.34, 3.17, navy],
    [25.68, 3.17, red],
    [27.2, 1.94, red],
    [27.85, 0.61, red],
    [28.2, 0, navy],
  ] as const)
    level = pillar(at, radius, color)(level);
  for (let i = 0; i < 20; i++) {
    const a = (i * tau) / 20,
      b = ((i + 1) * tau) / 20;
    const at = (r: number, h: number, k = a): Point => [
      x + Math.cos(k) * r,
      y + h,
      z + Math.sin(k) * r,
    ];
    props.span(at(4.39, 21.91), at(4.39, 23.11), 0.085, navy);
    props.span(at(4.39, 23.11), at(4.39, 23.11, b), 0.081, navy);
    if (i % 2 === 0) props.span(at(2.48, 22.4), at(2.48, 25.3), 0.114, navy);
  }
  for (let j = 0; j < 4; j++)
    props.box([x - 4.2 + 0.25 * j, y + 4 + j * 4.3, z], [0.92, 1.63, 0.82], navy);
  props.span([x, y + 27.5, z], [x, y + 31.5, z], 0.135, navy);
};
export const pagoda = (paint: Paint, p: Props, x: number, y: number, z: number, floors = 4) => {
  const wood = 0xd24127,
    edge = 0x843022,
    white = 0xfff0c8,
    slate = 0x20375b;
  p.box([x, y - 3, z], [20, 7, 20], 0x455875);
  p.box([x, y + 0.54, z], [21.2, 0.8, 21.2], 0x9d9884);
  for (let i = 0; i < floors; i++) {
    const w = 6.33 - i * 0.86;
    const a = y + 1 + i * 6.52;
    p.box([x, a + 2.57, z], [w * 1.91, 5.88, w * 1.91], white);
    p.box([x, a + 0.72, z], [w * 2.28, 1.4, w * 2.28], edge);
    p.box([x, a + 2.57, z], [w * 1.98, 2.53, w * 1.98], 0x3b3042);
    for (let step = -2; step <= 2; step++)
      for (const side of [-1, 1]) {
        p.box([x + step * w * 0.48, a + 2.71, z + w * side], [0.55, 4.7, 0.58], wood);
        p.box([x + w * side, a + 2.71, z + step * w * 0.48], [0.58, 4.7, 0.55], wood);
      }
    p.box([x, a + 3.79, z], [w * 2.18, 0.41, w * 2.18], wood);
    let last = -1;
    for (const [span, h, curve, tint] of [
      [1, 0.79, 0.1, edge],
      [1.59, 0, 1.11, wood],
      [1.73, 0.15, 1.14, slate],
      [1.74, 0.48, 1.15, 0x426480],
      [0.92, 1.61, 0.19, 0x324472],
      [i === floors - 1 ? 0.005 : 0.82, 4.37, 0, slate],
    ] as const) {
      const d = w * span;
      const rim = rimPoints(8, (u, v, t) => [x + d * u, a + 4.56 + h + curve * t * t, z + d * v]);
      last = paint.band(rim, () => tint, last);
    }
  }
  const top = y + floors * 6.52 + 3;
  p.span([x, top, z], [x, top + 9, z], 0.31, 0xeab551);
  for (let i = 0; i < 6; i++)
    p.turret([x, top + 1 + i * 1.07, z], [1.23 - i * 0.107, 0.43, 1.23 - i * 0.107], 0xf1c653);
};
