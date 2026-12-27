import * as THREE from 'three';
import type { CompiledTrack, SplineSample } from '@sim/track-math';
import { onBridge } from './port/bridge';
import { orchardLimits } from './grove/verge';
import { createAnimeToonMaterial } from './toon-utils';

export const addSupports = (group: THREE.Group, track: CompiledTrack) => {
  const stone = createAnimeToonMaterial(0x78838d);
  const cap = createAnimeToonMaterial(0xd3c3a6);
  const column = new THREE.CylinderGeometry(1, 1.25, 1, 8);
  const top = new THREE.CylinderGeometry(1.1, 1.1, 0.36, 8);
  const base = (x: number, y: number, z: number, radius: number) => {
    const height = Math.max(0.2, y + 4);
    const shaft = new THREE.Mesh(column, stone);
    shaft.scale.set(radius, height, radius);
    shaft.position.set(x, y - height / 2 - 0.2, z);
    const cornice = new THREE.Mesh(top, cap);
    cornice.scale.set(radius, 1, radius);
    cornice.position.set(x, y - 0.18, z);
    group.add(shaft, cornice);
  };

  const piers = (samples: readonly SplineSample[]) => {
    let last = -18;
    for (const s of samples) {
      if (s.s - last < 24) continue;
      last = s.s;
      base(s.position.x, s.position.y - 1.5, s.position.z, Math.min(2.8, s.width / 4));
    }
  };
  if (track.biome !== 'test_oval') {
    for (const branch of track.branchList) piers(branch.samples);
    const spans = track.tunnels.map(orchardLimits);
    piers(
      track.biome === 'sunset_harbor'
        ? track.samples.filter(
            (s) => !onBridge(s.t) && !spans.some(({ from, to }) => s.t >= from && s.t <= to),
          )
        : track.samples.filter((s) => s.t < 0.12 || s.t > 0.69),
    );
  }
  return { piers };
};
