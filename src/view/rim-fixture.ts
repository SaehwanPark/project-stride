import * as THREE from 'three';
import { MAIN_BRANCH_ID } from '@shared/branded';
import { sampleTrackAtNormalizedT, type CompiledTrack } from '@sim/track-math';
import type { frames } from './course-rim';
import { FURNITURE_LAYER } from './static-shade';

export type Rails = readonly ReturnType<typeof frames>[];
export type Side = -1 | 1;

// Follow the actual cap between neighbouring cross sections, including stair
// noses and changes in bank. Never jump to the far side of an open fork.
export function sockets(track: CompiledTrack, rails: Rails, group: THREE.Group) {
  return (t: number, side: Side) => {
    const sample = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, t);
    const { position: p, right: r, forward: f } = sample;
    const d = side * sample.width * 0.5;
    const x = p.x + r.x * d,
      z = p.z + r.z * d;
    const base = new THREE.Group();
    base.rotation.y = Math.atan2(-f.x, -f.z);
    let best = 0.85;
    for (const path of rails)
      for (let i = 0; i < path.length; i++) {
        const a = path[i]!;
        if (!a.length || (a.tx * f.x + a.tz * f.z) * side < 0.57) continue;
        const b = path[(i + 1) % path.length]!;
        const u = THREE.MathUtils.clamp(((x - a.x) * a.tx + (z - a.z) * a.tz) / a.length, 0, 1);
        const mix = THREE.MathUtils.lerp;
        const dx = mix(a.x, b.x, u),
          dz = mix(a.z, b.z, u);
        const distance = (dx - x) ** 2 + (dz - z) ** 2;
        if (distance >= best) continue;
        best = distance;
        base.position.set(
          dx + 0.256 * mix(a.nx, b.nx, u),
          mix(a.y, b.y, u),
          dz + 0.256 * mix(a.nz, b.nz, u),
        );
      }
    if (best >= 0.85) return;
    group.add(base);
    return base;
  };
}

export const fittings = () => {
  const cube = new THREE.BoxGeometry();
  const shaft = new THREE.CylinderGeometry(1, 1, 1, 12);
  const mat = new Map<number, THREE.Material>();
  return (
    group: THREE.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    round = false,
  ) => {
    let m = mat.get(c);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.53, metalness: 0.12 });
      mat.set(c, m);
    }
    const part = new THREE.Mesh(round ? shaft : cube, m);
    part.layers.enable(FURNITURE_LAYER);
    part.position.set(x, y, z);
    part.scale.set(round ? w / 2 : w, h, round ? d / 2 : d);
    group.add(part);
    return part;
  };
};
export type Fit = ReturnType<typeof fittings>;

export function print(w: number, h: number, art: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  art(canvas.getContext('2d')!);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return map;
}

export function stations(track: CompiledTrack) {
  const posts = [];
  const interval = track.metric.kind === 'metre' ? 100 : 200;
  for (let metres = interval; metres <= track.totalLength - 150; metres += interval) {
    const t = 1 - metres / track.totalLength;
    if (t <= 0.04 || t >= 0.96) continue;
    const side: Side = track.branchList.some(
      (b) => b.side === -1 && t >= b.forkT - 0.014 && t <= b.mergeT + 0.014,
    )
      ? 1
      : -1;
    posts.push({ metres, t, side });
  }
  return posts;
}
