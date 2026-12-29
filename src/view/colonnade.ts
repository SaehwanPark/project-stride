import * as THREE from 'three';
import { sampleTrackAtNormalizedT, type CompiledTrack } from '@sim/track-math';
import { SEA_LEVEL } from './bay-reflection';
import { FURNITURE_LAYER } from './static-shade';
import { shrineClearance } from './shrine-clearance';
import { fittings } from './rim-fixture';

// Support both feet at the same level even where there is no road below
// either one. Lantern anchors instead follow the bank of their own edge.
const halfSpan = 8.43; // torii_gate.pipe
export function colonnade(
  track: CompiledTrack,
  group: THREE.Group,
  gate?: THREE.Group,
  lantern?: THREE.Group,
) {
  const build = fittings();
  const root = new THREE.Group();
  root.name = 'Courtyard';
  for (const a of track.props) {
    if (a.kind !== 'torii_gate' && a.kind !== 'lantern') continue;
    const door = a.kind === 'torii_gate';
    const prop = door ? gate : lantern;
    if (!prop) continue;
    const { position: p, right: r, forward: f } = sampleTrackAtNormalizedT(track, a.branchId, a.t);
    // Keep the inner post on its own bank. Extend the lintel and move
    // the opposite post past both roads, without raising either foot.
    const left = shrineClearance(track, a.t, -1, 1.4);
    const right = shrineClearance(track, a.t, 1, 1.4);
    const side = Math.sign(a.lateralOffset);
    const room = track.metric.kind === 'metre' ? 0.94 : 0;
    const q = door
      ? (right - left) / 2
      : a.lateralOffset + side * (room + (side < 0 ? left : right));
    const k = a.scale;
    const footing = new THREE.Group();
    footing.name = a.kind;
    const y = p.y + q * r.y - (door ? 0.55 * k : 0);
    footing.position.set(p.x + r.x * q, y, p.z + r.z * q);
    footing.rotation.y = Math.atan2(f.x, f.z) + a.yawOffset;
    footing.scale.set(k + (door ? (right + left) / (2 * halfSpan) : 0), k, k);
    root.add(footing);
    footing.add(prop.clone(true));
    const depth = Math.max(0.91, (y - SEA_LEVEL + 1.42) / k);
    for (const x of door ? [-halfSpan, halfSpan] : [0]) {
      const w = door ? 2.061 : 1.295;
      build(footing, x, -depth / 2, 0, w * 0.854, depth, w * 0.872, 0x454b5e);
      build(footing, x, -0.097, 0, w, 0.211, w, 0xb5967b);
      build(footing, x, -0.268, 0, w * 0.92, 0.144, w * 0.962, 0x8f3a26);
      for (const dir of [-1, 1]) {
        build(
          footing,
          x,
          -depth / 2 - 0.153,
          w * 0.436 * dir,
          w * 0.52,
          depth - 0.318,
          0.082,
          0x686469,
        );
        build(footing, x, -0.659, 0.399 * w * dir, w * 0.906, 0.189, w * 0.189, 0xcd8360);
      }
    }
  }
  root.traverse((part) => {
    if (part instanceof THREE.Mesh) part.layers.enable(FURNITURE_LAYER);
  });
  group.add(root);
}
