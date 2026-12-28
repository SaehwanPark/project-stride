import * as THREE from 'three';
import { COURSE_SCALE } from '@sim/course-scale';
import type { CompiledTrack } from '@sim/track-math';
import { FURNITURE_LAYER } from './static-shade';
import { contours, frames } from './course-rim';
import { paintedFaces } from './coast/painted-faces';
import { coastModels, type Point } from './coast/coast-models';

type Node = ReturnType<typeof frames>[number];
// [distance out from road, height, color of face to next point, optional light]
type Profile = readonly [number, number, number, number?];
const at = (p: Node, d: number, h: number): Point => [p.x + p.nx * d, p.y + h, p.z + p.nz * d];
const mix = THREE.MathUtils.lerp;

export const buildRoadEdges = (track: CompiledTrack, group: THREE.Group) => {
  const dusk = track.biome === 'sunset_harbor';
  const metal = paintedFaces(),
    posts = coastModels();
  const root = new THREE.Group();
  root.name = 'Balustrade';
  // Keep the underside registered to the road even where two routes share a landing.
  const bottom = paintedFaces();
  for (const { vertices, indices } of track.decks) {
    let base = 0;
    for (let i = 0; i < vertices.length; i += 3) {
      const k = bottom.v(
        [vertices[i]!, vertices[i + 1]! - 1.82, vertices[i + 2]!],
        dusk ? 0x463351 : 0x48637a,
      );
      if (!i) base = k;
    }
    for (let i = 0; i < indices.length; i += 3)
      bottom.tri(base + indices[i]!, base + indices[i + 1]!, base + indices[i + 2]!);
  }
  bottom.install(group).name = 'Girders';
  const rails = contours(track.decks).map(frames);
  for (const points of rails) {
    let meter = 0,
      serial = 0;
    const perimeter = points.reduce((a, b) => a + b.length, 0);
    const pitch = perimeter / Math.max(1, Math.round(perimeter / (3.346 * COURSE_SCALE)));
    let next = pitch * 0.517;
    points.forEach((p, i) => {
      if (!p.length) return;
      const q = points[(i + 1) % points.length]!;
      const sun = dusk ? p.tz + 0.09 * p.tx : -0.48 * p.tz - 0.55 * p.tx;
      const side = 0.806 + 0.271 * sun;
      const shape = (s: Profile[]) => {
        for (let j = 1; j < s.length; j++) {
          const [d, h, c, br] = s[j - 1]!;
          const [e, k] = s[j]!;
          const fac = Math.abs(d - e) > Math.abs(h - k) ? 1 : 0.856;
          const l = br ?? (e >= d ? 2 * fac - side : side);
          metal.quad(
            metal.v(at(p, d, h), c, l),
            metal.v(at(q, d, h), c, l),
            metal.v(at(p, e, k), c, l),
            metal.v(at(q, e, k), c, l),
          );
        }
      };
      const pier = (
        height: number,
        width: number,
        tall: number,
        depth: number,
        c: number,
        d = 0.256,
      ) => {
        const t = (next - meter) / p.length;
        const a = at(p, d, height),
          b = at(q, d, height);
        const x = mix(a[0], b[0], t),
          y = mix(a[1], b[1], t),
          z = mix(a[2], b[2], t);
        const yaw = Math.atan2(p.tx, p.tz);
        posts.box([x, y, z], [width, tall, depth], c, yaw);
      };
      const stair = p.material === 'stairs' && !dusk;
      const turf = p.material === 'turf';
      const stone = dusk ? 0xb17c80 : 0xa5b1c0;
      const cool = dusk ? 0x613f5c : 0x536277;
      const warm = dusk ? 0xffe7c5 : stair ? 0xf4d097 : 0xfbf7dd;
      const sea = dusk ? 0x443750 : stair ? 0x683b36 : turf ? 0x185643 : 0x184360;
      const blue = dusk ? 0xcb4b3b : stair ? 0xc33827 : turf ? 0x20926c : 0x138399;
      const glint = dusk ? 0xffba4c : 0xfee49c;
      // Dressed stone with a projecting drip cap and a shadow line under the fascia.
      shape([
        [0, -1.97, cool, 0.65],
        [0.27, -1.97, cool],
        [0.32, -1.91, stone],
        [0.32, -0.68, cool, 0.62],
        [0.42, -0.61, sea],
        [0.46, -0.47, blue],
        [0.46, -0.264, cool, 0.58],
        [0.478, -0.237, stone],
        [0.478, 0.131, warm, 1],
        [0.446, 0.172, stair ? 0xdfb480 : dusk ? 0xf3b9a0 : 0xcbcdbd, 1],
        [0.051, 0.172, stair ? 0xb69273 : 0xe9dcbb, 1],
        [0.004, 0.134, cool],
        [0.004, -0.177, cool],
        [0, -0.189, 0],
      ]);
      const ivory = dusk ? 0xffd49e : stair ? 0xe8492a : 0xf1f6e8;
      shape([
        [0.164, 0.812, sea, 0.63],
        [0.164, 0.84, ivory, 0.871 - 0.19 * sun],
        [0.164, 0.91, warm, 1.03],
        [0.196, 0.943, warm, 1.125],
        [0.308, 0.943, ivory],
        [0.341, 0.912, ivory, 1 + 0.19 * sun],
        [0.341, 0.826, sea, 0.622],
        [0.164, 0.812, 0],
      ]);
      shape([
        [0.208, 0.452, sea],
        [0.208, 0.5, stair ? 0xbf3127 : dusk ? 0xe8a989 : 0x91c8cb, 0.99],
        [0.28, 0.5, blue],
        [0.28, 0.452, sea, 0.7],
        [0.208, 0.452, 0],
      ]);
      while (next < meter + p.length) {
        if (Math.min(p.nz * p.tx - p.nx * p.tz, q.nz * p.tx - q.nx * p.tz) > 0.741) {
          pier(0.19, 0.294, 0.202, 0.324, cool);
          pier(0.286, 0.256, 0.067, 0.252, blue);
          pier(0.546, 0.157, 0.636, 0.19, sea);
          pier(0.773, 0.184, 0.084, 0.253, blue);
          pier(0.832, 0.213, 0.066, 0.274, ivory);
          pier(0.577, 0.015, 0.251, 0.087, blue, 0.171);
          if (serial % 4 === 0) {
            pier(0.658, 0.076, 0.166, 0.216, sea, 0.168);
            pier(0.671, 0.054, 0.08, 0.183, glint, 0.136);
            pier(-0.986, 0.108, 1.708, 0.215, cool, 0.365);
          }
        }
        next += pitch;
        serial++;
      }
      meter += p.length;
    });
  }
  // The solid fascia is unlit below the roadway. A back face must not
  // receive an athlete's shadow from the far side of the bridge.
  const fascia = metal.install(root);
  fascia.name = 'Profile';
  posts.install(root);
  root.traverse((v) => {
    if (v instanceof THREE.Mesh) v.layers.enable(FURNITURE_LAYER);
  });
  group.add(root);
  return rails;
};
