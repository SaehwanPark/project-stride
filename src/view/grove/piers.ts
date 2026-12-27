import type { Props } from '../coast/coast-models';
import type { Verge } from './verge';
export const stonePalette = (dusk: boolean) => {
  const cream = dusk ? 0xffb26e : 0xffe1b1,
    limestone = dusk ? 0x9f4e5e : 0xb59885;
  const gold = 0xfbc267;
  const base = dusk ? 0x643848 : 0x695d5e;
  const dark = dusk ? 0x472641 : 0x2a3851;
  const steel = dusk ? 0x87525a : 0x647686;
  const material = dusk ? 0xbb6646 : 0xd4bb98;

  return { cream, limestone, gold, base, dark, steel, material, edge: dusk ? 0xdb9951 : 0x396366 };
};
type Stone = ReturnType<typeof stonePalette>;

export const parapet = (
  rail: Props,
  { aim, yaw }: Verge,
  shoe: number,
  facing: number,
  { steel, base, cream, dark, material }: Stone,
) => {
  const pad = (d: number, y: number, z: number, w: number, h: number, l: number, tint: number) =>
    rail.box(aim(d, y, z * facing), [w, h, l], tint, yaw);
  pad(11.88, (shoe - 0.26) * 0.5, 0.339, 2.99, -shoe + 1.269, 1.89, steel);
  pad(11.98, (shoe - 0.26) * 0.5, 0.8, 1.411, -shoe + 0.35, 1.614, base);
  pad(11.873, -0.721, 0.659, 3.721, 0.716, 2.526, cream);
  pad(11.924, 0.061, 0.627, 3.483, 0.816, 2.359, material);
  pad(11.852, 0.489, 0.611, 3.871, 0.311, 2.662, cream);
  pad(5.712, -1.421, 0.034, 12.681, 0.73, 0.617, base);
  pad(5.873, -1.072, 0.036, 12.413, 0.22, 0.803, cream);
  pad(5.813, -1.843, 0.039, 12.461, 0.175, 0.715, material);
  for (let k = 0; k < 6; k++) {
    pad(1.34 + k * 1.751, -0.112, 0.179, 0.224, 2.647, 0.761, steel);
    for (const h of [0.62, 1.124]) pad(2.23 + k * 1.751, h, 0.141, 1.888, 0.122, 0.196, dark);
  }
};

export const pier = (
  rail: Props,
  { aim, yaw, top }: Verge,
  shoe: number,
  { steel, base, cream, dark, material, gold, limestone }: Stone,
) => {
  const foot = -6.62 - top;
  const post = (at: number, thick: number, w: number, d: number, tint: number) =>
    rail.box(aim(11.59, at), [w, thick, d], tint, yaw);
  const h = shoe - foot;
  post(0.5 * (foot + shoe), h + 0.21, 4.977, 3.57, steel);
  post(0.5 * (foot + shoe), h + 0.27, 5.209, 2.312, base);
  post(foot + 2.177, 3.926, 5.864, 4.342, dark);
  post(foot + 4.181, 0.581, 5.77, 4.001, limestone);
  post(shoe - 0.692, 0.48, 5.396, 3.986, material);
  post(shoe - 0.263, 0.481, 5.77, 4.229, base);
  post(shoe + 0.366, 0.932, 6.012, 4.446, steel);
  post(shoe + 0.916, 0.482, 6.111, 4.47, cream);
  rail.box(aim(13.19, -0.37), [0.78, 2.331, 1.08], base, yaw);
  rail.turret(aim(12.924, 1.021), [0.623, 0.319, 0.623], gold);
};
