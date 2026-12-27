import * as THREE from 'three';
import { coastModels, type Point } from '../coast/coast-models';
import { seaMist } from './haze';
import { beyondHarbor } from './range';
import { shipyard } from './marina';
import { createViewRng } from '../toon-utils';

const slate = 0x565978,
  light = 0xffd597;
const navy = 0x2d304c,
  silver = 0xe5c5bd,
  orange = 0xfb7134,
  beacon = 0xffc45f;
const glass = [0x4b5692, 0x9f5262, 0x495894, 0xcb746a, 0x477589, 0x625684];
const sites = [
  [15, -526, 1, 0],
  [172, 86, 0, 1],
  [-197, 276, -1, 0],
  [-539, 61, 0, -1],
] as const;
type HarborSide = (typeof sites)[number];
function pierTools(
  [x, z, dx, dz]: HarborSide,
  models: ReturnType<typeof coastModels>,
  skin: ReturnType<typeof shipyard>,
  roll: () => number,
) {
  const at = (u: number, y: number, d: number): Point => [
    x + u * dx + d * dz,
    y,
    z + u * dz - d * dx,
  ];
  const foot = (u: number, d: number, w: number, b: number, n = 12) =>
    skin.lathe({ n, t: Math.PI / n, w, b, point: (a, h, v) => at(u + a, h, d + v) });
  const box = (
    u: number,
    bottom: number,
    d: number,
    w: number,
    h: number,
    b: number,
    tint: number,
  ) => {
    models.box(at(u, bottom + h / 2, d), [w, h, b], tint, Math.atan2(-dz, dx));
  };
  const beam = (a: Point, b: Point, w: number, color: number) => models.span(a, b, w, color);
  const tone = () => glass[Math.floor(roll() * glass.length)]!;
  function facade(u: number, d: number, w: number, h: number, n: number) {
    const building = foot(u, d, w, 1.091 * w, n);
    const end = { r: roll() > 0.5 ? 0.818 : 0.966, y: h };
    building.span({ r: 1, y: 2.45 }, end, tone(), true);
    const lid = { ...end, y: h + 0.956 };
    building.span(end, lid, roll() > 0.38 ? silver : beacon);
    building.lid(lid, navy);
    if (h > 38) {
      box(u, h + 0.84, d, w * 0.81, 4.72, w * 0.79, navy);
      box(u, h + 4.95, d, 0.616, h * 0.098, 1.037, navy);
    }
  }
  return { foot, box, beam, at, tone, facade };
}

type Builder = ReturnType<typeof pierTools>;

function landmark(line: number, { foot, box, beam, at, tone, facade }: Builder) {
  const rim = [
    { r: 1.055, y: -8 },
    { r: 1, y: 0.217 },
    { r: 0.996, y: 2.431 },
    { r: 1, y: 3.21 },
  ] as const;
  const island = foot(0, -5, 93, 68, 17);
  island.span(rim[0], rim[1], navy);
  island.span(rim[1], rim[2], 0x88606b);
  island.span(rim[2], rim[3], beacon);
  island.lid(rim[3], slate);
  if (line === 0) {
    // Paired white sails lean toward the inlet.
    for (const side of [-1, 1]) {
      const building = foot(side * 24, -6, 21, 32, 20);
      const lower = { r: 1, y: 3 };
      const peak = { r: 0.418, y: side > 0 ? 88 : 71, cut: -15 * side, slide: 8 * side };
      const tip = { ...peak, y: peak.y + 2.41 };
      building.span(lower, peak, 0x2b5b83, true);
      building.span(peak, tip, silver);
      building.lid(tip, navy);
      for (let i = 0; i < 20; i += 5)
        beam(building.at(lower, i), building.at(tip, i), 1.35, silver);
    }
    box(0, 22, 0, 36, 4.26, 12, silver);
    box(0, 23.3, 0, 36, 1.61, 12.3, glass[2]!);
  } else if (line === 1) {
    // The finish light is a tapered truss with two observation floors.
    const section = (a: number, k: number, r: number) =>
      at(r * Math.cos((a * Math.PI) / 2 + 0.786), k, r * Math.sin((a * Math.PI) / 2 + 0.786) - 6);
    const stages = [
      [2.8, 29],
      [17, 21],
      [34, 13.2],
      [53, 8.68],
      [69, 7.5],
      [91, 5.85],
      [114, 3.03],
      [138, 1.34],
    ] as const;
    for (const [index, [y, r]] of stages.entries()) {
      if (index === 0) continue;
      const [h, s] = stages[index - 1]!;
      const dye = index % 2 === 0 ? silver : orange;
      for (let k = 0; k < 4; k++) {
        const a = section(k, h, s),
          b = section(k, y, r);
        beam(a, b, 1.657, dye);
        beam(b, section(k + 1, y, r), 1.025, dye);
        beam(a, section(k + 1, y, r), 0.658, dye);
        beam(b, section(k + 1, h, s), 0.621, dye);
      }
    }
    for (const [y, w] of [
      [62, 22],
      [103, 10.9],
    ] as const) {
      const deck = foot(0, -6, w, w, 16);
      deck.span({ r: 0.34, y: y - 6 }, { r: 1, y }, silver);
      deck.span({ r: 1, y }, { r: 0.981, y: y + 1.28 }, beacon);
      deck.span({ r: 0.981, y: y + 1.28 }, { r: 0.89, y: y + 5.22 }, 0x273a62, true);
      deck.span({ r: 0.89, y: y + 5.22 }, { r: 0.44, y: y + 8.91 }, silver);
      deck.lid({ r: 0.44, y: y + 8.91 }, 0x7a5479);
    }
    box(0, 136.7, -6, 2.311, 15, 2.311, silver);
    box(0, 151.3, -6, 2.803, 3, 2.821, 0xff3530);
    facade(-48, -2, 13.41, 32, 10);
    facade(44, 2, 14.51, 28, 6);
  } else if (line === 2) {
    for (let k = -2; k <= 2; k++) {
      const shift = Math.abs(k);
      const top = 82 - 8 * shift - 4 * k;
      const mark = foot(k * 22, 5 * shift, 11.14, 16, 6);
      mark.span({ r: 1, y: 3 }, { r: 0.89, y: top, cut: 5 }, 0x436891, true);
      mark.span({ r: 0.89, y: top, cut: 5 }, { r: 0.89, y: top + 1.68, cut: 5 }, light);
      mark.lid({ r: 0.89, y: top + 1.68, cut: 5 }, navy);
    }
  } else {
    for (let j = -2; j <= 2; j++) {
      const u = j * 19 + 7;
      facade(u, 0, 8.57, 21 + (j % 3) * 2.6, 16);
      box(u, 9, -9.1, 1.5, 25, 1.53, 0xe5b695);
    }
    box(7, 32, -9, 80, 3.4, 3.8, navy);
    box(7, 35.11, -9, 80.1, 0.813, 3.91, beacon);
    for (let j = 0; j < 9; j++) {
      const a = at(-32 + j * 8.63, 35.18, -10.28),
        b = at(-32 + (j + 1) * 8.63, 39.057, -10.28);
      beam(a, b, 0.57, silver);
      beam(b, at(-32 + (j + 1) * 8.63, 35.18, -10.28), 0.481, orange);
    }
    for (const k of [-1, 1]) {
      const u = 61 * k;
      box(u, 2.8, 5, 6, 54, 6, 0xd54a3b);
      box(u, 56, 5, 6.17, 13, 6.17, silver);
      box(u, 68, 5, 6.21, 6.22, 6.21, 0xcb534b);
    }
  }
  // The low public pier ties each landmark to the sea.
  const footway = foot(0, -46, 39, 12, 20);
  footway.span({ r: 1, y: 2.88 }, { r: 0.922, y: 10 }, tone(), true);
  footway.span({ r: 0.922, y: 10 }, { r: 1.094, y: 11.366 }, silver);
  footway.lid({ r: 1.094, y: 11.366 }, 0x645a83);
}

function market(line: number, { box, facade }: Builder, roll: () => number) {
  const [lo, hi] = (
    [
      [-468, 117],
      [-548, 112],
      [-303, 309],
      [-125, 324],
    ] as const
  )[line]!;
  const mid = 0.5 * (lo + hi);
  box(mid, -8, 99, hi - lo, 11, 132, navy);
  box(mid, 2.713, 99, hi - lo + 1, 0.721, 133, 0x91808a);
  // Stone quay with an iron lip, lit windows and mooring piers.
  box(mid, -5, 29.2, hi - lo, 8.21, 11.821, 0x443951);
  box(mid, 2.954, 26, hi - lo + 0.16, 0.66, 13.1, 0xf59f7a);
  box(mid, 1.03, 23, hi - lo + 0.18, 0.489, 3.31, 0xff9c64);
  let position = lo + 12;
  while (position < hi - 18) {
    const w = 13.4 + 0.87 * roll();
    if (Math.abs(position) > 112) {
      const frontage = 16 + roll() * 2;
      const high = 8 + roll() * 9;
      const face = roll() > 0.5 ? 0xc59293 : 0x926878;
      box(position, -7, frontage, w, high + 7, 15.5, face);
      box(position, high - 0.39, frontage, w + 0.9, 1.038, 16.8, 0x443e66);
      box(position, high - 1.14, frontage - 7.79, w + 0.222, 0.54, 0.746, 0xd7bec6);
      for (let j = 0; j < 3; j++) {
        const lamp = roll() > 0.47 ? 0xffcb72 : 0x72536c;
        box(position - 4.16 + j * 4.16, 4.05, frontage - 7.922, 3.7, 2.218, 0.68, lamp);
      }
      box(position, 1.492, frontage - 8.721, w + 1.559, 1.48, 6.4, 0x675275);
      for (const s of [-1, 1])
        box(position + w * s * 0.416, -7, frontage - 10.84, 1.468, 9.061, 1.61, navy);
      if (roll() > 0.42) {
        const spot = position - 1.346;
        box(spot, high + 0.16, frontage, 6.37, 2.68, 7.867, navy);
        box(spot, high + 2.47, frontage, 1.531, 2.784, 1.866, orange);
      }
    }
    position += w + 3.63 + roll() * 5.51;
  }
  for (let j = 0; j < 3; j++) {
    let start = lo + 0.99;
    while (start < hi - 26) {
      const w = 9.95 + 6.11 * roll();
      const u = start + w;
      const d = 55 + 44 * j + roll() * 6;
      if (u + w < hi && (j > 0 || Math.abs(u) > 103)) {
        const tower = 13.6 + 12 * roll() + Math.pow(roll(), 3.115) * (j * 29 + 5);
        const sides = [4, 5, 4, 6, 8, 12][Math.floor(roll() * 6)]!;
        facade(u, d, w, tower, sides);
      }
      start += 2 * w + 1 + roll() * 6;
    }
  }
}
export function skyline(group: THREE.Group) {
  const town = new THREE.Group();
  town.name = 'Waterfront';
  const props = coastModels(),
    skin = shipyard();
  const roll = createViewRng(328226);
  for (const [i, row] of sites.entries()) {
    const tools = pierTools(row, props, skin, roll);
    landmark(i, tools);
    market(i, tools, roll);
  }
  props.install(town);
  skin.install(town);
  beyondHarbor(town);
  seaMist(town);
  group.add(town);
}
