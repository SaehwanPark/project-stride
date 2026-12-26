import type { Vec3 } from '@shared/index';
import type { SplineSample } from './track-sampling';
import { deckStrip, surfaceBands } from './tread';

interface Face {
  readonly origin: Vec3;
  readonly u: Vec3;
  readonly v: Vec3;
  readonly inverse: number;
}
export type GroundIndex = ReadonlyMap<number, readonly Face[]>;
const cell = (v: number) => Math.floor(v / 8);
const key = (x: number, z: number) => x * 65536 + z;

// Store the exact triangles used by both the renderer and the fixed colliders.
// Only actual landings need a query. No Rapier state enters the fixed step.
export const compileFloor = (paths: readonly (readonly SplineSample[])[]): GroundIndex => {
  const index = new Map<number, Face[]>();
  for (const path of paths)
    for (const lane of surfaceBands(path)) {
      const { vertices, indices } = deckStrip(path, lane, path !== paths[0]);
      for (let i = 0; i < indices.length; i += 3) {
        const at = (k: number) => {
          const a = indices[i + k]! * 3;
          return { x: vertices[a]!, y: vertices[a + 1]!, z: vertices[a + 2]! };
        };
        const origin = at(0),
          b = at(1),
          c = at(2);
        const sub = (p: Vec3) => ({ x: p.x - origin.x, y: p.y - origin.y, z: p.z - origin.z });
        const u = sub(b),
          v = sub(c);
        const area = u.x * v.z - u.z * v.x;
        if (Math.abs(area) < 1e-7) continue;
        const face = { origin, u, v, inverse: 1 / area };
        const x1 = cell(Math.max(origin.x, b.x, c.x)),
          z1 = cell(Math.max(origin.z, b.z, c.z));
        for (let x = cell(Math.min(origin.x, b.x, c.x)); x <= x1; x++)
          for (let z = cell(Math.min(origin.z, b.z, c.z)); z <= z1; z++) {
            const id = key(x, z),
              bucket = index.get(id);
            if (bucket) bucket.push(face);
            else index.set(id, [face]);
          }
      }
    }
  return index;
};

export const floorPoint = (index: GroundIndex, point: Vec3): Vec3 => {
  const bucket = index.get(key(cell(point.x), cell(point.z)));
  if (!bucket) return point;
  let top = -Infinity;
  for (const { origin, u, v, inverse } of bucket) {
    const dx = point.x - origin.x,
      dz = point.z - origin.z;
    const a = (dx * v.z - dz * v.x) * inverse;
    if (a < 0 || a > 1) continue;
    const b = (u.x * dz - u.z * dx) * inverse;
    if (b < 0 || a + b > 1) continue;
    // The upper strip wins at overlapping forks, but ignore a separate overpass.
    const y = origin.y + a * u.y + b * v.y - 0.02;
    if (Math.abs(point.y - y) < 0.18) top = Math.max(top, y);
  }
  return Number.isFinite(top) ? { ...point, y: top } : point;
};
