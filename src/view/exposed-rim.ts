import type { Vec3 } from '@shared/index';
import type { Deck } from '@sim/junctions';

const cross = (a: Vec3, b: Vec3, p: Vec3) => (b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x);

function triangles(deck: Deck) {
  const { vertices: points, indices } = deck;
  const point = (i: number) => {
    const k = indices[i]! * 3;
    return { x: points[k]!, y: points[k + 1]!, z: points[k + 2]! };
  };
  const faces = [];
  for (let i = 0; i < indices.length; i += 3) {
    const a = point(i),
      b = point(i + 1),
      c = point(i + 2);
    const area = cross(a, b, c);
    if (Math.abs(area) < 1e-8) continue;
    const corners = area > 0 ? [a, b, c] : [a, c, b];
    faces.push({
      corners,
      left: Math.min(a.x, b.x, c.x),
      right: Math.max(a.x, b.x, c.x),
      near: Math.min(a.z, b.z, c.z),
      far: Math.max(a.z, b.z, c.z),
      low: Math.min(a.y, b.y, c.y),
      high: Math.max(a.y, b.y, c.y),
    });
  }
  return faces;
}

// The two materials can change independently inside a fork. Keep both
// collision strips intact, but remove the rail wherever another strip is
// underneath it. Clip in plan against each triangle's three half planes.
export function exposedRim(decks: readonly Deck[]) {
  const main = decks.filter((d) => !d.branch).flatMap(triangles);
  const cuts = decks.filter((d) => d.branch).flatMap(triangles);
  return (a: Vec3, b: Vec3, branch: boolean) => {
    const left = Math.min(a.x, b.x),
      right = Math.max(a.x, b.x);
    const near = Math.min(a.z, b.z),
      far = Math.max(a.z, b.z);
    const low = Math.min(a.y, b.y) - 0.18,
      high = Math.max(a.y, b.y) + 0.18;
    const covered: [number, number][] = [];
    for (const f of branch ? main : cuts) {
      if (f.left > right || f.right < left || f.near > far || f.far < near) continue;
      if (f.low > high || f.high < low) continue;
      let start = 0,
        end = 1;
      for (let k = 0; k < 3; k++) {
        const p = f.corners[k]!,
          q = f.corners[(k + 1) % 3]!;
        const u = cross(p, q, a),
          v = cross(p, q, b);
        if (u < 0 && v < 0) {
          end = 0;
          break;
        }
        if (u < 0) start = Math.max(start, u / (u - v));
        if (v < 0) end = Math.min(end, u / (u - v));
      }
      if (end > start) covered.push([start, end]);
    }
    const at = (t: number) => ({
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      z: a.z + (b.z - a.z) * t,
    });
    const visible: [Vec3, Vec3][] = [];
    let t = 0;
    for (const [start, end] of covered.sort((x, y) => x[0] - y[0])) {
      if (start > t) visible.push([at(t), at(start)]);
      t = Math.max(t, end);
    }
    if (t < 1) visible.push([at(t), b]);
    return visible;
  };
}
