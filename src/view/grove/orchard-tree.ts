import * as THREE from 'three';
import type { Paint } from '../coast/painted-faces';
import type { Point } from '../coast/coast-models';
type Knot = readonly [Point, number];
type Locate = (d: number, h: number, f?: number) => Point;
type Crown = (p: Point, w: number, h: number, pink: boolean, deep: boolean) => void;
export const plantTrees = (ink: Paint, dusk: boolean, random: () => number, leaf: Crown) => {
  const count = 9;
  const sun = new THREE.Vector3(
    ...(dusk ? ([-1, 0.19, -0.1] as const) : ([0.48, 0.68, -0.55] as const)),
  ).normalize();
  const face = new THREE.Vector3();
  const bark = new THREE.Color();
  const color = new THREE.Color();
  const line = (path: Knot[], stamp: number) => {
    let prev = -1;
    const side = new THREE.Vector3();
    const along = new THREE.Vector3();
    const other = new THREE.Vector3();
    for (const [j, [pt, beam]] of path.entries()) {
      along
        .fromArray(path[j + 1]?.[0] ?? pt)
        .sub(other.fromArray(path[j - 1]?.[0] ?? pt))
        .normalize();
      // Carry the previous ring's orientation past each fork to avoid twisting the bark.
      if (!j) other.set(0, 0, 1);
      else other.crossVectors(along, side);
      side.crossVectors(other, along).normalize();
      other.crossVectors(along, side);
      const points: Point[] = [];
      const shades: number[] = [];
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + stamp + j * 0.127;
        face.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
        const width =
          beam * (1.025 + 0.082 * Math.sin(a * 3 - stamp) + 0.031 * Math.cos(a * 4.2 + j));
        points.push([pt[0] + face.x * width, pt[1] + face.y * width, pt[2] + face.z * width]);
        const exposure =
          0.812 +
          0.349 * face.dot(sun) +
          0.117 * Math.sin(14 * a) +
          0.163 * Math.sin(pt[1] * 1.124 + stamp);
        shades.push(exposure);
      }
      prev = ink.band(points, (i) => color.copy(bark).multiplyScalar(shades[i] ?? 1), prev);
    }
  };
  return (aim: Locate, pink: boolean) => {
    const bend = random() * 2 - 1;
    const angle = random() * Math.PI * 2;
    const radius = 0.394 + random() * 0.311;
    const height = 11.125 + random() * 3.781 + (pink ? 0 : 1.24);
    const reach = 5.774 + random() * 4.916;
    const trunk = 5.523 + random() * 1.657;
    const start = aim(trunk, 0.079);
    const one = aim(trunk + 0.42 * bend, 1.146, -0.227);
    const two = aim(trunk + 0.916 * bend, 2.949, bend * 0.74);
    const knot = aim(trunk + bend, 4.188, bend);
    const arm = aim(trunk - reach * 0.295, height * 0.603, 1.843 * bend);
    const end = aim(2.92 - reach * 0.467, height * 0.788, bend);
    bark.setHex(dusk ? 0x643b48 : pink ? 0x664344 : 0x604338);
    line(
      [
        [start, radius * 1.82],
        [one, radius * 1.09],
        [two, radius * 0.922],
        [knot, radius * 0.819],
        [arm, radius * 0.606],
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
          [aim(trunk + u * 2.81, 0.36, v * 2.53), 0.074],
        ],
        a,
      );
    }
    const off = aim(trunk + 1.736, height * 0.491, -0.79);
    line(
      [
        [knot, radius * 0.627],
        [off, radius * 0.479],
      ],
      angle + 0.83,
    );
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
        0.441 * origin[0] + 0.559 * bud[0] + 0.231 * bend,
        0.491 * origin[1] + 0.509 * bud[1],
        0.512 * origin[2] + 0.488 * bud[2] + 0.11 * bend,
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
