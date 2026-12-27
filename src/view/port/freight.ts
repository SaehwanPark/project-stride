import * as THREE from 'three';
import { createViewRng } from '../toon-utils';

export const crate = { width: 2.44, height: 2.59, length: 12.12 } as const;
// The two long sides, the corrugated roof and both locking doors share a single atlas.
function panels() {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 256;
  const p = canvas.getContext('2d')!;
  const paint = (tint: string, x: number, y: number, w: number, h: number) => {
    p.fillStyle = tint;
    p.fillRect(x, y, w, h);
  };
  paint('#9b96ae', 0, 0, 1536, 256);
  for (const [x, w] of [
    [0, 1024],
    [1024, 256],
    [1280, 256],
  ] as const) {
    paint('#363148', x + 2, 2, w - 4, 252);
    paint('#eadfd8', x + 8, 9, w - 16, 223);
    for (let i = 0; i < w - 30; i += 28) {
      paint('#978c9f', x + 14 + i, 19, 11, 202);
      paint('#c1bdc9', x + 17 + i, 19, 8, 202);
      paint('#ffefe3', x + 25 + i, 19, 6, 202);
    }
    for (const u of [12, w - 29])
      for (const y of [6, 217]) {
        paint('#fffaed', x + u, y, 17, 19);
        paint('#423857', x + u + 4, y + 6, 10, 9);
      }
  }
  for (const x of [1030, 1146, 1160, 1266]) {
    paint('#1d2141', x, 7, 9, 231);
    paint('#cbc1b9', x + 3, 7, 4, 218);
    for (const y of [32, 113, 192]) paint('#57577c', x - 2, y, 14, 9);
  }
  paint('#f7f2ec', 1066, 35, 57, 47);
  for (const y of [44, 53, 62]) paint('#263551', 1073, y, 44, 5);
  for (let i = 0; i < 4; i++) {
    paint('#283054', 760 + i * 42, 51, 32, 53);
    paint('#f3f2dd', 765 + i * 42, 59, 24, 36);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function freight() {
  const entries: { p: THREE.Vector3; tint: number }[] = [];
  const roll = createViewRng(42685);
  const swatches = [0xfd632f, 0xf7e5b8, 0x544a68, 0x188184, 0x467b96, 0xd94e3d, 0xffb45b];
  function stack(floor: THREE.Vector3, count: number) {
    for (let j = 0; j < count; j++) {
      const p = floor.clone();
      p.y += crate.height * (j + 0.5);
      entries.push({ p, tint: swatches[Math.floor(roll() * swatches.length)]! });
    }
  }
  function install(group: THREE.Group) {
    const geo = new THREE.BoxGeometry(crate.width, crate.height, crate.length);
    const uv = geo.getAttribute('uv');
    for (let j = 0; j < uv.count; j++) {
      const end = j >= 16,
        top = j >= 8 && !end;
      const l = end ? 1024 : top ? 1280 : 0,
        w = j < 8 ? 1024 : 256;
      uv.setX(j, (l + 3 + (w - 6) * uv.getX(j)) / 1536);
    }
    const mat = new THREE.MeshLambertMaterial({ map: panels(), emissive: 0x241a22 });
    const mesh = new THREE.InstancedMesh(geo, mat, entries.length);
    const matrix = new THREE.Matrix4(),
      tone = new THREE.Color();
    entries.forEach(({ p, tint }, i) => {
      mesh.setMatrixAt(i, matrix.makeTranslation(p.x, p.y, p.z));
      mesh.setColorAt(i, tone.setHex(tint));
    });
    mesh.name = 'Freight';
    mesh.computeBoundingSphere();
    group.add(mesh);
  }
  return { stack, install };
}
