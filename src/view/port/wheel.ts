import { landing } from './landing';
import * as THREE from 'three';
import { steelwork } from './steelwork';
import { passengerCars } from './cabin';
import { axisHeight, turn, orbit, bearing } from './bearing';
const navy = 0x37334e,
  blue = 0x2d5683,
  red = 0xeb4025,
  gold = 0xffb73a,
  pearl = 0xffe9ce;
const cyan = 0x86deeb,
  coral = 0xff6551;

function point(theta: number, r: number, x: number) {
  return new THREE.Vector3(x, r * Math.cos(theta), r * Math.sin(theta));
}
const at = (x: number, y: number, z: number) => new THREE.Vector3(-133 + x, y, -107 + z);

const count = 24;
function struts(group: THREE.Group) {
  const stand = steelwork(),
    { tube, box, beam } = stand;
  tube(at(-8, axisHeight, 0), at(8, axisHeight, 0), 3.172, blue);
  for (const s of [-1, 1]) {
    const tip = at(s * 6.545, axisHeight, 0);
    tube(at(4.941 * s, axisHeight, 0), at(7.282 * s, axisHeight, 0), 6.183, navy);
    tube(at(7.251 * s, axisHeight, 0), at(7.726 * s, axisHeight, 0), 5.857, gold, true);
    tube(at(7.654 * s, axisHeight, 0), at(8.061 * s, axisHeight, 0), 4.631, red);
    tube(at(8 * s, axisHeight, 0), at(8.212 * s, axisHeight, 0), 1.574, pearl, true);
    for (const d of [-1, 1]) {
      const toe = at(12.037 * s, 4.762, 16.733 * d);
      tube(toe, tip, 1.84, pearl);
      tube(toe, tip.clone().lerp(toe, 0.635), 2.016, red);
      tube(toe, tip.clone().lerp(toe, 0.757), 2.173, blue);
      tube(toe, tip.clone().lerp(toe, 0.871), 2.36, pearl);
      tube(toe, tip.clone().lerp(toe, 0.911), 2.552, gold, true);
      tube(at(12.037 * s, 3, 16.733 * d), toe, 4.84, navy);
      beam(at(12.55 * s, 7.91, 15.273 * d), at(7.247 * s, 39.644, 0.237 * d), 0.219, pearl, true);
    }
    tube(at(11.52 * s, 8.538, -15), at(11.52 * s, 8.538, 15), 0.679, red);
    for (let j = 0; j < 3; j++) {
      const z = (j - 1) * 5.191;
      box(at(s * 6.073, 5.19, z), 6.23, 0.42, 5.16, creamStone);
      box(at(s * 8.233, 7.097, z), 1.011, 3.698, 4.986, blue);
      box(at(s * 8.233, 7.478, z), 1.391, 1.053, 4.21, gold, true);
      beam(at(s * 3.661, 8.934, z), at(s * 8.207, 9.242, z), 0.539, blue);
      box(at(s * 6.134, 9.342, z), 5.686, 0.463, 5.203, red);
      box(at(s * 6.134, 9.661, z), 5.753, 0.213, 5.222, pearl, true);
      box(at(s * 6.134, 9.927, z), 5.284, 0.412, 4.982, blue);
    }
  }
  stand.install(group, 'Arcade');
}
const creamStone = 0xd69c83;
export function wheel(group: THREE.Group) {
  landing(group);
  struts(group);
  const rim = steelwork(),
    { tube, beam } = rim;
  const p = (n: number, r: number, x: number) => point((turn * n) / count, r, x);
  for (let i = 0; i < count; i++) {
    tube(p(i, orbit, -3.537), p(i, orbit, 3.537), 0.551, blue);
    for (const s of [-1, 1]) {
      const side = s * 2.791;
      for (let j = 0; j < 3; j++) {
        const d = i + j / 3,
          e = i + (j + 1) / 3;
        tube(p(d, orbit, side), p(e, orbit, side), 0.63, red);
        tube(p(d, orbit - 2.761, side), p(e, orbit - 2.761, side), 0.468, blue);
        tube(
          p(d, orbit + 0.052, side + s * 0.298),
          p(e, orbit + 0.052, side + s * 0.298),
          0.291,
          pearl,
          true,
        );
        tube(
          p(d, orbit - 2.771, side + s * 0.248),
          p(e, orbit - 2.771, side + s * 0.248),
          0.214,
          gold,
          true,
        );
      }
      for (const d of [-0.5, 0.5])
        beam(p(i, orbit, side), p(i + d, orbit - 2.761, side), 0.16, pearl);
      const tip = p(i, orbit, side);
      tube(p(i, orbit, side), p(i, orbit, 3.74 * s), 1.197, navy);
      tube(p(i, orbit, 3.662 * s), p(i, orbit, 3.926 * s), 0.974, i % 3 ? gold : cyan, true);
      tube(p(i, 2.136, side), p(i, orbit - 2.761, side), 0.13, pearl);
      beam(p(i, orbit - 2.761, side), tip, 0.361, red);
      beam(p(i, 2.136, side), p(i + 1, 2.136, side), 0.286, red);
      if (i % 2 === 0) {
        for (const d of [-1, 1]) tube(p(i + d, 11.739, side), p(i, 3.4, side), 0.217, coral);
        tube(p(i, 5.44, side), p(i, 15.76, side), 0.17, gold, true);
      }
    }
  }
  tube(p(0, 0, -4.533), p(0, 0, 4.533), 4.941, red);
  return bearing(group, rim, passengerCars(count));
}
