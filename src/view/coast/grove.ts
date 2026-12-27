import * as THREE from 'three';
import { createViewRng } from '../toon-utils';
import type { Point } from './coast-models';
type Cluster = { p: Point; width: number; height: number; shade: number; yaw: number };
const cedarMap = (tall: boolean) => {
  const rng = createViewRng(tall ? 371 : 985);
  const board = document.createElement('canvas');
  board.width = 704;
  board.height = 640;
  const c = board.getContext('2d');
  if (!c) return null;
  c.translate(161, 93);
  c.strokeStyle = '#423137';
  c.beginPath();
  c.moveTo(190, 556);
  c.lineTo(194, 108);
  c.lineWidth = tall ? 9 : 19;
  c.stroke();
  const patch = (x: number, y: number, w: number, h: number, a: number, hex: string) => {
    c.fillStyle = hex;
    c.beginPath();
    c.ellipse(x, y, w, h, a, 0, Math.PI * 2);
    c.fill();
  };
  // Lighter tips are painted after the shade below each bough.
  const oak = ['#0a3c35', '#0e5749', '#14624c', '#25835c', '#3d995a', '#69b659', '#a2cc51'];
  const fir = ['#0c3442', '#154e50', '#19585a', '#1c7158', '#379160', '#57a864', '#87c26b'];
  const palette = tall ? fir : oak;
  const bough = (x: number, y: number, w: number, direction: number, t: number) => {
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(192, y + 36);
    c.lineTo(x, y);
    c.stroke();
    const up = tall ? 0.73 : -0.32;
    for (let j = 0; j < 10; j++) {
      const u = rng();
      const z = w * (0.25 + 0.38 * rng());
      const start = x + direction * w * (u - 0.45);
      const high = y + (u - 0.45) * w * up + rng() * w * 0.42 - z * 0.5;
      const tint = Math.min(3, Math.floor(t * 1.23 + rng() * 2.4));
      patch(start, high, z, z * 0.564, up * direction, palette[tint] ?? '#19585a');
      for (let k = 0; k < 56; k++) {
        const l = rng() * 2 - 1;
        const h = 1.38 * (1 - k / 55) - 0.852;
        const at = high + (h + 0.436 * rng()) * z * 0.657 + up * l * z * 0.738;
        const lit =
          tint +
          (k < 19 ? 0 : k < 38 ? 1 : 2) +
          (rng() > 0.75 ? 1 : 0) +
          (l * direction > 0.65 ? 1 : 0);
        patch(
          start + l * z,
          at,
          1.69 + z * 0.184 * rng(),
          1.25 + z * 0.106 * rng(),
          rng() - 0.59 + up * direction,
          palette[Math.min(6, lit)] ?? '#87c26b',
        );
      }
    }
  };
  if (tall) {
    for (let i = 0; i < 36; i++) {
      const y = 369 - i * 10.53;
      const r = 14 + y * (0.316 + 0.082 * Math.sin(i * 0.84));
      const side = i % 2 === 0 ? 1 : -1;
      bough(193 + side * r * 0.43, y, r * (0.45 + 0.37 * rng()), side, i / 36);
    }
    for (let j = 0; j < 11; j++)
      patch(187 + rng() * 11, 15 + rng() * 38, 4, 12, rng() - 0.5, fir[3 + (j % 4)] ?? '#379160');
  } else {
    for (let i = 0; i < 23; i++) {
      const angle = i * 2.39;
      const x = 190 + Math.cos(angle) * 103 + 24 * Math.sin(angle * 4);
      const y = 343 - i * 11.81 + Math.sin(angle + 2) * 44;
      bough(x, y, 59 + rng() * 26, x < 192 ? -1 : 1, i / 23);
    }
  }
  const map = new THREE.CanvasTexture(board);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
};

export const grove = () => {
  const big: Cluster[] = [],
    fir: Cluster[] = [];
  const plant = (p: Point, h: number, w: number, shade: number, angle: number, tall: boolean) => {
    const tree = tall ? fir : big;
    tree.push({ p, width: w, height: h, shade, yaw: angle });
  };
  const install = (group: THREE.Group) => {
    for (const batch of [big, fir]) {
      if (!batch.length) continue;
      const mat = new THREE.MeshBasicMaterial({
        map: cedarMap(batch === fir),
        alphaTest: 0.465,
        side: THREE.DoubleSide,
      });
      const plane = new THREE.PlaneGeometry(1, 1, 1, 2);
      plane.translate(0, 0.5, 0);
      const mesh = new THREE.InstancedMesh(plane, mat, batch.length * 3);
      const dummy = new THREE.Object3D(),
        color = new THREE.Color();
      batch.forEach(({ p, width, height, shade, yaw }, k) => {
        for (let j = 0; j < 3; j++) {
          dummy.position.set(...p);
          dummy.rotation.set(0.036, yaw + (j * Math.PI) / 3, 0.033, 'YXZ');
          dummy.scale.set(width * 1.9, height * 1.24 * (1 - 0.041 * j), 1);
          dummy.updateMatrix();
          mesh.setMatrixAt(k * 3 + j, dummy.matrix);
          mesh.setColorAt(k * 3 + j, color.setHex(shade));
        }
      });
      group.add(mesh);
    }
  };
  return { plant, install };
};
