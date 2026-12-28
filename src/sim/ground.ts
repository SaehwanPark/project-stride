import type { SurfaceType, Vec3 } from '@shared/index';
import { DECK_LIFT } from './tread';
import type { Deck } from './junctions';

interface Face {
  readonly surface: SurfaceType;
  readonly origin: Vec3;
  readonly u: Vec3;
  readonly v: Vec3;
  readonly inverse: number;
}
interface GroundCell {
  readonly tolerance: number;
  readonly uniform: SurfaceType | null;
  readonly faces: readonly Face[];
}
export type GroundIndex = ReadonlyMap<number, GroundCell>;
const cell = (v: number) => Math.floor(v / 8);
const key = (x: number, z: number) => x * 65536 + z;

// Store the exact triangles used by both the renderer and the fixed colliders.
// At a fork, the two runners can be on different routes above the very same surface.
export const compileFloor = (decks: readonly Deck[], tolerance = 0): GroundIndex => {
  const index = new Map<number, { tolerance: number; uniform: SurfaceType | null; faces: Face[] }>();
  for (const { vertices, indices, surface } of decks) {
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
      const face = { surface, origin, u, v, inverse: 1 / area };
      const x1 = cell(Math.max(origin.x, b.x, c.x)),
        z1 = cell(Math.max(origin.z, b.z, c.z));
      for (let x = cell(Math.min(origin.x, b.x, c.x)); x <= x1; x++)
        for (let z = cell(Math.min(origin.z, b.z, c.z)); z <= z1; z++) {
          const id = key(x, z),
            bucket = index.get(id);
          if (bucket) {
            bucket.faces.push(face);
            if (bucket.uniform !== surface) bucket.uniform = null;
          } else index.set(id, { tolerance, uniform: surface, faces: [face] });
        }
    }
  }
  return index;
};

const floorHit = (bucket: GroundCell | undefined, point: Vec3) => {
  if (!bucket) return null;
  const { tolerance } = bucket;
  let top = -Infinity;
  let material: SurfaceType | null = null;
  for (const { origin, u, v, inverse, surface } of bucket.faces) {
    const dx = point.x - origin.x,
      dz = point.z - origin.z;
    const a = (dx * v.z - dz * v.x) * inverse;
    if (a < -tolerance || a > 1 + tolerance) continue;
    const b = (u.x * dz - u.z * dx) * inverse;
    if (b < -tolerance || a + b > 1 + tolerance) continue;
    // The upper strip wins at overlapping forks, but ignore a separate overpass.
    const y = origin.y + a * u.y + b * v.y - DECK_LIFT;
    if (y > top && Math.abs(point.y - y) < 0.18) {
      top = y;
      material = surface;
    }
  }
  return material && { height: top, surface: material };
};

const cellAt = (index: GroundIndex, p: Vec3) => index.get(key(cell(p.x), cell(p.z)));

export const floorContact = (index: GroundIndex, point: Vec3) =>
  floorHit(cellAt(index, point), point);

// Most cells contain one material. Only test triangles near a change of surface.
export const floorSurface = (index: GroundIndex, point: Vec3, expected: SurfaceType) => {
  const bucket = cellAt(index, point);
  if (!bucket || bucket.uniform === expected) return expected;
  return floorHit(bucket, point)?.surface ?? expected;
};
