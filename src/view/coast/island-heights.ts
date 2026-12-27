import { Color, MathUtils } from 'three';
import type { Paint } from './painted-faces';
import { planLots, type Monument } from './lodging';

export type Site = readonly [
  x: number,
  z: number,
  widthRadius: number,
  depthRadius: number,
  height: number,
  homes: number,
  monument?: Monument,
];
const ease = MathUtils.smoothstep;
// Leave a submerged edge outside the furthest headland.
const extent = 2.49;

export const gradeIsland = (sheet: Paint, site: Site, random: () => number) => {
  const [cx, cz, w, d, h, homes, icon] = site;
  const color = new Color();
  const n = Math.max(16, Math.ceil((Math.max(w, d) * extent) / 2.13));
  const phase = 0.002 * cx * cz;
  const stride = n + 1;
  const field = new Float32Array(stride * stride);
  const natural = (u: number, v: number) => {
    const r = Math.hypot(u, v),
      angle = Math.atan2(v, u);
    const shoulder =
      0.065 * Math.sin(angle * 5 + phase) +
      0.044 * Math.cos(angle * 7 + phase) +
      0.025 * Math.sin(angle * 13 + phase);
    const span = ease(r, 0.244, 1.13);
    const rise = Math.max(0, 1 - span + shoulder * span);
    const ridge =
      0.163 * Math.sin(u * 6 + phase) * Math.cos(v * 6) +
      0.108 * Math.sin(v * 9 + phase) +
      0.026 * Math.sin(v * 19 + u * 23);
    const curve = rise + rise * ridge * (icon ? ease(r, 0.26, 0.63) : 1);
    const y = (h + 6) * curve;
    const f = y / 5.42 - Math.floor(y / 5.42);
    return -6 + y + 0.61 * (ease(f, 0.34, 0.69) - f) * 5.42 * ease(r, 0.16, 0.52);
  };
  const { lots, grade: height } = planLots(w, d, natural, homes, random, icon, phase);
  for (let j = 0; j <= n; j++)
    for (let k = 0; k <= n; k++) {
      const i = j * stride + k;
      const u = (k / n) * extent - extent / 2,
        v = (j / n) * extent - extent / 2;
      const x = cx + w * u,
        z = cz + d * v,
        y = height(u, v);
      field[i] = y;
      const dx = (y - height(u + 0.024, v)) / (w * 0.024);
      const dz = (y - height(u, v + 0.024)) / (d * 0.024);
      const lit = (0.68 + 0.48 * dx - 0.55 * dz) / Math.hypot(dx, dz, 1);
      const slope = Math.hypot(dx, dz);
      const c = Math.sin(z * 0.09 + x * 0.08) + Math.cos(x * 0.061 - z * 0.116);
      const grass = c > 0.23 ? 0x87bb53 : c < -0.91 ? 0x317858 : 0x639d4e;
      if (y < 0.08) color.setHex(y < -2 ? 0xdecca1 : 0xe4d6aa);
      else if (slope > 0.728) color.setHex(y > 7 ? 0x46665e : 0x6e776d);
      else color.setHex(grass);
      let occlusion = 1;
      for (const l of lots) {
        const dist = Math.hypot(u * w - l.x + l.w * 0.456, v * d - l.z - l.w * 0.654);
        if (dist < l.w * 2.42)
          occlusion = Math.min(occlusion, 0.562 + 0.438 * ease(dist / l.w, 1, 2.42));
      }
      const ix = sheet.v(
        [x, y, z],
        color,
        occlusion * (0.637 + 0.541 * lit) * (0.844 + 0.26 * random()),
      );
      if (j && k) sheet.quad(ix - stride - 1, ix - 1, ix - stride, ix);
    }
  // Reuse the visible triangles and Float32 heights for roots and foundations.
  // Trees lie inside 91% of the island radius, leaving a full-cell margin.
  const ground = (u: number, v: number) => {
    const px = (u / extent + 0.5) * n,
      pz = (v / extent + 0.5) * n;
    const i = Math.floor(px) + Math.floor(pz) * stride;
    const left = px - Math.floor(px),
      up = pz - Math.floor(pz);
    const high = left + up > 1;
    const a = field[high ? i + stride + 1 : i]!;
    return (
      a +
      (high ? 1 - left : left) * (field[high ? i + stride : i + 1]! - a) +
      (high ? 1 - up : up) * (field[high ? i + 1 : i + stride]! - a)
    );
  };
  return { lots, phase, ground };
};
