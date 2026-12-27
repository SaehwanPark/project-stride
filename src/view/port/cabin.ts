import * as THREE from 'three';
import { paintedFaces } from '../coast/painted-faces';
import { turn } from './bearing';

export function passengerCars(count: number) {
  const faces = paintedFaces();
  const n = 24;
  const point = (i: number, y: number, r: number): [number, number, number] => {
    const a = ((i + 0.5) * turn) / n;
    return [Math.cos(a) * r, y, Math.sin(a) * r * 0.996];
  };
  function skirt(
    y: number,
    r: number,
    h: number,
    s: number,
    tint: number,
    light = 1,
    pane = false,
  ) {
    for (let i = 0; i < n; i++) {
      const a = ((i + 1) * turn) / n;
      const glow =
        0.793 - 0.322 * Math.cos(a) + 0.274 * Math.sin(a + 0.38) + 0.174 * Math.cos(6 * a);
      const pillar = i % 3 === 1;
      const color = pane ? (pillar ? 0x30455a : tint) : tint;
      const tone = light * (pane && pillar ? 0.418 : glow);
      const p = faces.v(point(i, y, r), color, tone);
      faces.v(point(i + 1, y, r), color, tone);
      faces.v(point(i, h, s), color, tone * 1.215);
      faces.v(point(i + 1, h, s), color, tone * 1.215);
      faces.quad(p, p + 1, p + 2, p + 3);
    }
  }
  function cap(y: number, r: number, tint: number) {
    const c = faces.v([0, y, 0], tint, 1);
    for (let i = 0; i < n; i++)
      faces.tri(c, faces.v(point(i, y, r), tint), faces.v(point(i + 1, y, r), tint));
  }
  cap(-4.178, 1.211, 0x352e4b);
  skirt(-4.178, 1.211, -3.822, 1.803, 0xa21f38);
  skirt(-3.822, 1.803, -3.683, 1.855, 0xffb449, 1.583);
  skirt(-3.683, 1.855, -3.289, 1.965, 0xff582e);
  skirt(-3.289, 1.965, -3.112, 1.982, 0xffd7a3, 1.87);
  skirt(-3.112, 1.982, -2.82, 2, 0x22516e, 0.581, true);
  skirt(-2.82, 2, -1.803, 1.966, 0xfbaa62, 1.512, true);
  skirt(-1.803, 1.966, -1.48, 1.889, 0xffecbc, 1.712, true);
  skirt(-1.48, 1.889, -1.259, 2.073, 0x852946);
  skirt(-1.259, 2.073, -1.115, 1.944, 0xffbe6d, 1.821);
  skirt(-1.115, 1.944, -0.818, 1.137, 0xed363a);
  skirt(-0.818, 1.137, -0.798, 0.521, 0xffd582);
  skirt(-0.798, 0.521, 0.03, 0.412, 0x4f415d);
  cap(0.03, 0.412, 0x413345);
  const { geometry: geo, material: mat } = faces.install(new THREE.Group());
  const cars = new THREE.InstancedMesh(geo, mat, count);
  const swatch = [0xfff5dc, 0xd9efff, 0xffc7ca, 0xfff5ed];
  for (let i = 0; i < count; i++) cars.setColorAt(i, new THREE.Color(swatch[i % 4]!));
  return cars;
}
