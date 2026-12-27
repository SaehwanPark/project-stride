import { createViewRng } from '../toon-utils';
import { woodcut } from './bark';
import type { Paint } from '../coast/painted-faces';
import type { Point } from '../coast/coast-models';
type Locate = (d: number, h: number, f?: number) => Point;
type Crown = (
  p: Point,
  w: number,
  h: number,
  pink: boolean,
  deep: boolean,
  dice?: () => number,
) => void;
export const plantTrees = (ink: Paint, dusk: boolean, random: () => number, leaf: Crown) => {
  const { line, bark } = woodcut(ink, dusk);
  return (aim: Locate, pink: boolean) => {
    const bend = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const radius = 0.394 + random() * 0.311;
    const height = 11.125 + random() * 3.781 + (pink ? 0 : 1.24);
    const reach = 5.774 + random() * 4.916;
    const trunk = 5.523 + random() * 1.657;
    const sprout = createViewRng(781 + Math.floor(angle * 1092));
    const fork = 2.97 + sprout() * 3.23;
    const curve = (sprout() - 0.5) * 2;
    const drift = (sprout() - 0.5) * 2;
    const start = aim(trunk, -0.19);
    const one = aim(trunk - 0.286 * curve, 1.374, -0.4 * drift);
    const two = aim(trunk + 0.651 * bend, fork * 0.631, bend * 0.84);
    const knot = aim(trunk + bend + 0.271 * curve, fork, bend * 0.51 + drift * 0.731);
    const shift = trunk - reach * (0.162 + sprout() * 0.322);
    const arm = aim(shift, height * 0.544, 2.41 * drift);
    const end = aim(3.17 - reach * 0.476, height * 0.769, bend);
    const shoulder = aim(
      (trunk + bend + shift) * 0.5 + 0.482 * curve,
      fork * 0.49 + height * 0.282,
      bend * 0.2 + drift * 1.6,
    );
    const wrist = aim(
      (shift + 3.17 - reach * 0.476) * 0.5 - 0.649,
      height * 0.656,
      drift + 2 * bend,
    );
    bark.setHex(dusk ? (pink ? 0x82464f : 0x524050) : pink ? 0x7d5352 : 0x5b4b37);
    line(
      [
        [start, radius * 1.82],
        [one, radius * 1.09],
        [two, radius * 0.922],
        [knot, radius * 0.819],
        [shoulder, radius * 0.71],
        [arm, radius * 0.547],
        [wrist, radius * 0.484],
        [end, radius * 0.423],
      ],
      angle,
    );
    for (let i = 0; i < 4; i++) {
      const a = angle + i * 1.571;
      const u = Math.cos(a) * radius,
        v = Math.sin(a) * radius;
      line(
        [
          [one, radius * 0.54],
          [aim(trunk + u * 1.54, 0.532, v * 1.47), radius * 0.37],
          [aim(trunk + u * 2.81, 0.245, v * 2.53), 0.074],
        ],
        a,
      );
    }
    const off = aim(
      trunk + 1.03 + sprout() * 2.4,
      height * (0.439 + sprout() * 0.171),
      -2.253 * drift,
    );
    const spur = curve < 0 ? two : knot;
    const elbow = aim(
      trunk + 1.6 + curve,
      0.5 * (spur[1] + off[1]) - start[1] + 0.332 * bend,
      -1.33 * drift + bend,
    );
    line(
      [
        [spur, radius * 0.602],
        [elbow, radius * 0.489],
        [off, radius * 0.366],
      ],
      angle + 0.736,
    );
    for (let j = 0; j < 3; j++) {
      const side = j === 1 ? -1 : 1;
      const base = j === 0 ? elbow : j === 1 ? shoulder : knot;
      const d = trunk + (j === 0 ? 2.472 : j === 1 ? -4.62 : -0.79) + sprout() * 1.1;
      const h = base[1] - start[1] + 1.06 + sprout() * 1.808;
      const f = side * (1.48 + sprout() * 2.57) * Math.sign(drift || 1);
      const tip = aim(d, h, f),
        b = aim(0.48 * (d + trunk + bend * 2), h - 0.88, f * 0.542 + drift * 0.537);
      line(
        [
          [base, radius * 0.337],
          [b, 0.123],
          [tip, 0.044],
        ],
        angle + j,
      );
      const out = aim(d + 1.5 * side, h - 0.49, f + 0.679);
      line(
        [
          [b, 0.098],
          [out, 0.04],
        ],
        angle + j + 0.2,
      );
      leaf(tip, 1.29 + sprout() * 0.292, 0.84 + sprout() * 0.49, pink, true, sprout);
      leaf(out, 0.86, 0.68, pink, sprout() > 0.57, sprout);
    }
    const limbs = 9;
    for (let j = 0; j < limbs; j++) {
      const side = j < 4 ? 1 : -1;
      const origin = side > 0 ? off : j < 6 ? arm : end;
      const d =
        side > 0
          ? 6.51 + random() * 3.37
          : j < 6
            ? 1.804 + random() * 1.78
            : 5.333 - reach + random() * 2.414;
      const f = (((j + (j < 4 ? 1 : 0)) % 5) - 2) * 1.707 + (random() - 0.5) * 1.711;
      const h = height * (j < 4 ? 0.746 + random() * 0.21 : 0.876 + random() * 0.224);
      const bud = aim(d, h, f);
      const bridge: Point = [
        0.441 * origin[0] + 0.559 * bud[0] + 0.698 * (sprout() - 0.5),
        0.491 * origin[1] + 0.509 * bud[1] + 0.761 * (sprout() - 0.5),
        0.512 * origin[2] + 0.488 * bud[2] + 1.25 * (sprout() - 0.5),
      ];
      line(
        [
          [origin, radius * 0.337],
          [bridge, radius * 0.21],
          [bud, 0.07],
        ],
        angle + j,
      );
      const target = aim(d + (j % 2 === 1 ? 1.749 : -1.544), h - 0.431, f + 0.714);
      line(
        [
          [bridge, 0.124],
          [target, 0.048],
        ],
        angle - j,
      );
      const w = 2.08 + 1.46 * random();
      leaf(bud, w, 1.476 + 0.556 * random(), pink, j < 4);
      if (j % 2 === 0) leaf(target, w * 0.696, 1.236, pink, true);
    }
  };
};
