import * as THREE from 'three';
import type { Point } from './coast-models';

export const paintedFaces = () => {
  const pos: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  const color = new THREE.Color();
  const v = (p: Point, tint: number | THREE.Color, light = 1) => {
    pos.push(...p);
    if (typeof tint === 'number') color.setHex(tint);
    else color.copy(tint);
    colors.push(color.r * light, color.g * light, color.b * light);
    return pos.length / 3 - 1;
  };
  const tri = (a: number, b: number, c: number) => indices.push(a, b, c);
  const quad = (a: number, b: number, c: number, d: number) => indices.push(a, b, c, c, b, d);
  const band = (list: Point[], tints: (k: number) => number | THREE.Color, prev = -1) => {
    const offset = pos.length / 3;
    list.forEach((p, i) => {
      v(p, tints(i));
      if (prev >= 0) {
        const q = (i + 1) % list.length;
        quad(prev + i, offset + i, prev + q, offset + q);
      }
    });
    return offset;
  };
  const install = (
    group: THREE.Group,
    mat: THREE.Material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
    }),
  ) => {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    const mesh = new THREE.Mesh(geometry, mat);
    group.add(mesh);
    return mesh;
  };
  return { v, band, tri, quad, install };
};
export type Paint = ReturnType<typeof paintedFaces>;
// Walk each side of a rectangular eave in order so adjoining strips share their corners.
export const rimPoints = (segments: number, point: (u: number, v: number, t: number) => Point) => {
  const rim: Point[] = [];
  for (const edge of [
    (t: number) => [1, t] as const,
    (t: number) => [-t, 1] as const,
    (t: number) => [-1, -t] as const,
    (t: number) => [t, -1] as const,
  ]) {
    for (let j = 0; j < segments; j++) {
      const t = (j * 2) / segments - 1;
      const [u, v] = edge(t);
      rim.push(point(u, v, t));
    }
  }
  return rim;
};
