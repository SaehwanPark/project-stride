import * as THREE from 'three';
import { MAIN_BRANCH_ID } from '@shared/branded';
import { sampleTrackAtNormalizedT, type CompiledTrack } from '@sim/track-math';
import { steelwork } from './steelwork';

const red = 0xef3926,
  brick = 0xa52032,
  saffron = 0xff772c;
const ink = 0x372c52,
  blue = 0x404567,
  stone = 0xa98787,
  cream = 0xffe7c4;
const gold = 0xffb843,
  ivory = 0xffefbe;

const frameAt = (track: CompiledTrack, t: number) => {
  const { position: p, right, forward } = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, t);
  const point = (side: number, y: number, f = 0) =>
    new THREE.Vector3(
      p.x + right.x * side + forward.x * f,
      p.y + y,
      p.z + right.z * side + forward.z * f,
    );
  return { point, level: p.y };
};

const foundations = [0.265, 0.3045, 0.384, 0.398] as const;

export const onBridge = (t: number) => t >= foundations[0] - 0.007 && t <= foundations[3] + 0.007;

const crossSection = (track: CompiledTrack) => (t: number) => {
  const { point, level } = frameAt(track, t);
  // Open the west half to expose the route arrow before the fork.
  const factor = 1 + 0.186 * THREE.MathUtils.smoothstep(t, 0.33, 0.38);
  return { point: (x: number, y: number, f = 0) => point(x * factor, y, f), level };
};

type Frame = ReturnType<typeof crossSection>;
type Steel = ReturnType<typeof steelwork>;

function piers(frame: Frame, { beam, tube }: Steel) {
  for (const [index, t] of foundations.entries()) {
    const { level, point: p } = frame(t);
    const tower = index === 1 || index === 2;
    const offset = tower ? 10.93 : 10.11;
    const radius = tower ? 5.161 : 3.83;
    for (const s of [-1, 1]) {
      const x = offset * s;
      const pier = (y: number) => p(x, y - level);
      tube(pier(-8), pier(1.374), radius * 1.74, ink);
      tube(pier(0.5), pier(2.23), radius * 1.66, stone);
      tube(pier(2.08), p(x, -4.29), radius, blue);
      tube(p(x, -6), p(x, -5.6), radius * 1.074, cream);
      tube(p(x, -4.84), p(x, -2.42), radius * 1.32, stone);
      tube(p(x, -2.59), p(x, -2.18), radius * 1.37, brick);
      if (!tower) {
        tube(p(x, -2.43), p(x, 1.244), 2.531, brick);
        tube(p(x, 1.09), p(x, 1.48), 2.717, cream);
        tube(p(x, 1.47), p(x, 1.69), 2.31, gold, true);
        continue;
      }
      const l = (y: number, f = 0) => p(s * (offset - y * 0.031), y, f);
      beam(l(-2.39), l(34.678), 2.324, index === 1 ? red : 0xd6312b);
      for (const along of [-1, 1]) {
        beam(l(-1, along * 1.151), l(34.67, along * 1.151), 0.42, brick);
        tube(l(1.52, along * 1.289), l(31.97, along * 1.289), 0.167, gold, true);
      }
      for (const h of [-1, 7.58, 17.021, 28.769, 32.94]) {
        tube(l(h - 0.574), l(h + 0.451), 3.508, brick);
        tube(l(h), l(h + 0.219), 3.568, saffron);
      }
      if (index === 1) beam(l(7.76), p(4.547 * s, 15.339), 1.077, red);
      else beam(l(7.76), l(18.271), 0.987, saffron);
      if (index === 1) beam(l(16), p(-s * 10, 28.84), 0.609, brick);
      else {
        beam(l(15.73), p(0, 24.46), 1.26, red);
        beam(l(21.12), p(0, 29.15), 0.958, brick);
        for (const f of [-0.537, 0.537]) tube(l(21.12, f), p(0, 29.15, f), 0.258, gold, true);
        beam(l(34.05), l(36.013), 1.043, saffron);
      }
      tube(l(33.23), l(34.78), 3.198, ink);
      tube(l(34.78), l(35.285), 2.869, ivory, true);
      tube(l(35.26), l(35.69), 2.721, red);
      tube(l(35.688), l(36.28), 0.766, 0xff3514, true);
    }
    beam(p(-offset, -2.93), p(offset, -2.93), 2.489, brick);
    if (!tower) continue;
    for (const h of index === 1 ? [15.237, 28.873, 32.85] : [28.873, 32.85]) {
      beam(p(-10.16, h), p(10.16, h), 1.409, red);
      beam(p(-9.78, h - 0.72), p(9.78, h - 0.72), 0.366, brick);
      for (const f of [-0.745, 0.745])
        beam(p(-9.78, h + 0.28, f), p(9.78, h + 0.28, f), 0.131, index === 1 ? gold : ivory, true);
    }
    for (const s of [-1, 1]) {
      const h = index === 1 ? 15.237 : 28.873;
      const axis = p(0, h, s * 0.837);
      tube(axis, p(0, h, s * 0.941), 2.226, ink);
      tube(p(0, h, s * 0.925), p(0, h, s * 0.988), 1.723, index === 1 ? gold : ivory, true);
    }
  }
}
function cables(frame: Frame, { beam, tube }: Steel) {
  // Seat the backstays in shore piers. Each hanger meets a cross girder below the banked road.
  for (let k = 0; k < 3; k++) {
    const from = foundations[k]!,
      to = foundations[k + 1]!;
    const segments = [10, 24, 5][k]!;
    const end = (i: number) => frame(from + ((to - from) * i) / segments).point;
    for (let j = 0; j <= segments; j++) {
      const p = end(j);
      const q = end(Math.max(0, j - 1));
      beam(p(-10.08, -2.136), p(10.08, -2.136), 0.779, brick);
      if (!j) continue;
      for (const s of [-1, 1]) {
        const x = 9.853 * s;
        beam(q(x, -1.27), p(x, -1.27), 1.026, red);
        beam(q(x, -2.783), p(x, -2.783), 0.508, brick);
        const peak = j % 2 === 0 ? -1.31 : -2.762;
        beam(q(x, peak), p(x, -4.082 - peak), 0.377, red);
        beam(q(x, -0.767), p(x, -0.767), 0.204, gold, true);
        if (k !== 1) continue;
        const cable = (n: number) => end(n)(x, 5.59 + 26.36 * ((2 * n) / segments - 1) ** 2);
        const tip = cable(j);
        tube(cable(j - 1), tip, 0.507, red);
        tube(p(x, -1.24), tip, 0.162, brick);
        tube(tip.clone().setY(tip.y - 0.482), tip, 0.473, brick);
        tube(tip.clone().setY(tip.y - 0.458), tip.clone().setY(tip.y - 0.221), 0.519, ivory, true);
      }
    }
    if (k !== 1)
      for (const s of [-1, 1]) {
        const edge = end(k === 0 ? 0 : segments)(10.11 * s, 1.247);
        const peak = end(k === 0 ? segments : 0)(9.86 * s, 31.93);
        tube(edge, peak, 0.483, brick);
        tube(edge, edge.clone().lerp(peak, 0.085), 0.866, stone);
        tube(edge.clone().lerp(peak, 0.079), edge.clone().lerp(peak, 0.087), 0.954, gold, true);
      }
  }
}
export function bridge(track: CompiledTrack, group: THREE.Group) {
  const plates = steelwork(),
    frame = crossSection(track);
  piers(frame, plates);
  cables(frame, plates);
  plates.install(group, 'West strait', true);
}
