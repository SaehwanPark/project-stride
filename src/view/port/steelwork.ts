import * as THREE from 'three';
import { FURNITURE_LAYER } from '../static-shade';

type Piece = { matrix: THREE.Matrix4; tint: number };
type Assembly = Piece[];

export const steelwork = () => {
  const stone: Assembly = [],
    rod: Assembly = [],
    lit: Assembly = [],
    globe: Assembly = [];
  const vertical = new THREE.Vector3(0, 1, 0),
    front = new THREE.Vector3(0, 0, 1);
  function segment(
    a: THREE.Vector3,
    b: THREE.Vector3,
    w: number,
    color: number,
    light = false,
    round = false,
    depth = w,
  ) {
    const y = b.clone().sub(a);
    const length = y.length();
    y.normalize();
    const x = new THREE.Vector3()
      .crossVectors(y, Math.abs(y.y) > 0.84 ? front : vertical)
      .normalize();
    const z = x.clone().cross(y);
    const matrix = new THREE.Matrix4().makeBasis(x, y, z);
    matrix.scale(new THREE.Vector3(w, length + 0.083 * Math.min(w, depth), depth));
    matrix.setPosition(a.clone().lerp(b, 0.5));
    const batch = round ? (light ? globe : rod) : light ? lit : stone;
    batch.push({ matrix, tint: color });
  }
  const tube = (a: THREE.Vector3, b: THREE.Vector3, w: number, tint: number, lit = false) =>
    segment(a, b, w, tint, lit, true);
  function box(
    center: THREE.Vector3,
    w: number,
    h: number,
    d: number,
    tint: number,
    light = false,
  ) {
    const batch = light ? lit : stone;
    batch.push({ matrix: new THREE.Matrix4().makeScale(w, h, d).setPosition(center), tint });
  }
  const install = (root: THREE.Group, name: string, shadow = false) => {
    const dark = new THREE.MeshLambertMaterial({ emissive: 0x1e1022 });
    const glint = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.82, 1.53, 1.32) });
    const tone = new THREE.Color();
    for (const [batch, light, round] of [
      [stone, false, false],
      [rod, false, true],
      [lit, true, false],
      [globe, true, true],
    ] as const) {
      if (!batch.length) continue;
      const geo = round ? new THREE.CylinderGeometry(0.5, 0.5, 1, 10) : new THREE.BoxGeometry();
      const mesh = new THREE.InstancedMesh(geo, light ? glint : dark, batch.length);
      mesh.name = name + (round ? ' rod' : ' beam') + (light ? ' light' : '');
      if (shadow && !light) mesh.layers.enable(FURNITURE_LAYER);
      batch.forEach(({ matrix, tint }, i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, tone.setHex(tint));
      });
      mesh.computeBoundingSphere();
      root.add(mesh);
    }
  };
  return { beam: segment, tube, box, install };
};
