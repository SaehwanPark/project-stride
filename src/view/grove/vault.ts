import * as THREE from 'three';
import type { CompiledTrack } from '@sim/track-math';
import type { Paint } from '../coast/painted-faces';
import type { Point, Props } from '../coast/coast-models';
import { parapet, pier, stonePalette } from './piers';
import { verge } from './verge';

type Section = readonly [distance: number, level: number, tint: number];
type Span = { from: number; to: number; n: number };
const mix = THREE.MathUtils.lerp;
const part = 28;

const seal = (p: Paint, profile: Point[], shape: Section[], limestone: number) => {
  const contour = shape.map(([x, y]) => new THREE.Vector2(x, y));
  const tris = THREE.ShapeUtils.triangulateShape(contour, []);
  const ends = profile.map((v) => p.v(v, limestone));
  for (const [a, b, c] of tris) {
    if (a === undefined || b === undefined || c === undefined) continue;
    const i = ends[a],
      j = ends[b],
      k = ends[c];
    if (i !== undefined && j !== undefined && k !== undefined) p.tri(i, j, k);
  }
};

export const arches = (
  track: CompiledTrack,
  section: Span,
  dir: number,
  p: Paint,
  rail: Props,
  dusk: boolean,
) => {
  const colors = stonePalette(dusk);
  const { cream, limestone, gold, base, dark, steel, material, edge } = colors;
  const { from, to, n } = section;
  const at = (t: number) => verge(track, mix(from, to, t), dir);
  let last = -1;
  for (let i = 0; i <= n * part; i++) {
    const site = at(i / (n * part));
    const { aim, top, width, yaw, bank } = site;
    const a = i % part;
    const u = (2 * a) / part - 1;
    const bow = Math.sqrt(Math.max(0, 1 - u * u * 1.233));
    const shoe = -Math.min(11.736, top * 0.674 + 2.731);
    const spring = mix(shoe, -3.17, bow);

    const stone = a % 2 === 0 ? cream : material;
    // Trace the underside of the deck and the garden up to the outer arch, then
    // sweep back to the centreline under the road. Both halves meet at bank=0.
    const crown: Section[] = [
      [-width * 0.5, -1.38 - bank, steel],
      [0.29, -1.38, steel],
      [0.45, -0.283, base],
      [0.719, -0.189, 0x565d62],
      [1.044, -0.02, 0xe1bb90],
      [3.684, 0.043, 0xcdac83],
      [3.986, 0.423, 0x51773e],
      [9.946, 0.423, 0x70a144],
      [11.531, 0.508, 0x859d38],
      [12.687, 0.537, 0x477348],
      [12.784, 0.68, cream],
      [13.292, 0.68, cream],
      [13.292, 0.327, 0xb59885],
      [13.226, 0.126, dark],
      [13.078, -0.11, base],
      [13.351, -0.441, material],
      [13.351, -0.784, cream],
      [13.102, -1.09, base],
      [12.983, -1.128, limestone],
      [12.917, spring + 1.431, limestone],
      [13.272, spring + 1.241, dark],
      [13.486, spring + 1.174, stone],
      [13.486, spring + 0.53, stone],
      [13.05, spring + 0.36, base],
      [13.021, spring + 0.01, base],
      [12.764, spring, steel],
      [12.413, spring - 0.18, dark],
      [10.716, spring - 0.249, 0x2a3049],
      [10.692, spring - 0.533, 0x192b39],
    ];

    const facing = i === 0 ? -1 : 1;
    const outside = i === 0 || i === n * part;
    const air = 10.69 + width * 0.5;
    const impost = (d: number) =>
      mix(spring - 0.533, -4.092 - bank, Math.sqrt(Math.max(0, 1 - d * d)));
    for (let j = 0; j <= 18; j++) {
      const d = j === 18 ? 0 : Math.cos((j * Math.PI) / 36);
      const x = air * d - width * 0.5;
      const y = impost(d);
      crown.push([x, y, dark]);

      if (!outside || j === 18) continue;
      const nextD = Math.cos(((j + 0.961) * Math.PI) / 36);
      const foot = aim(x, y + 0.231, facing * 0.263);
      const cap = aim(x, y + 0.836, facing * 0.263);
      const light = j % 5 === 0 ? cream : material;

      const start = p.v(foot, light);
      p.v(cap, light);
      p.v(aim(nextD * air - width * 0.5, impost(nextD) + 0.231, facing * 0.26), light);
      p.v(aim(nextD * air - width * 0.5, impost(nextD) + 0.836, facing * 0.26), light);
      p.quad(start, start + 1, start + 2, start + 3);
    }
    if (outside) parapet(rail, site, shoe, facing, colors);
    if (a === 0) {
      const archY = impost(0.531);
      const from = aim(air * 0.531 - width * 0.5, archY + 0.18);
      const to = aim(9.41, shoe - 0.39);
      rail.span(from, to, 0.312, dark);
      rail.span(
        aim(0.198, impost((width * 0.5 + 0.198) / air) + 0.02),
        aim(10.74, shoe + 0.56),
        0.217,
        base,
      );
    }

    const coords = crown.map(([x, y]) => aim(x, y));
    last = p.band(coords, (j) => crown[j]?.[2] ?? limestone, last);
    if (outside) seal(p, coords, crown, limestone);
    if (a === 0) pier(rail, site, shoe, colors);
    if (a === part / 2) {
      rail.box(aim(13.269, -1.621), [0.691, 2.86, 1.113], material, yaw);
      rail.box(aim(13.629, -1.42), [0.187, 0.786, 0.73], dark, yaw);
      rail.turret(aim(13.792, -1.409), [0.253, 0.627, 0.253], gold);
    }
    if (i % 2 === 0) {
      rail.span(aim(12.851, 0.513), aim(12.851, 1.763), 0.073, edge);
      if (i > 0)
        for (const h of [0.914, 1.686])
          rail.span(at((i - 2) / (n * part)).aim(12.851, h), aim(12.851, h), 0.092, edge);
    }
  }
};
