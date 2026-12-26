import * as THREE from 'three';
import { asMeters } from '@shared/branded';
import type { CompiledTrack, SplineSample } from '@sim/track-math';
import { createAnimeToonMaterial } from './toon-utils';

// A service road outside the timed course, tangent to both stadium straights.
export const serviceRoad = (track: CompiledTrack): SplineSample[] => {
  const end = track.samples.at(-1)!;
  const start = track.samples[0]!;
  const a = new THREE.Vector3().copy(end.position);
  const b = new THREE.Vector3().copy(start.position);
  if (a.distanceTo(b) < 4 || track.biome === 'test_oval') return [];
  const reach = a.distanceTo(b) * 0.47;
  const curve = new THREE.CubicBezierCurve3(
    a,
    a.clone().addScaledVector(new THREE.Vector3().copy(end.forward), reach),
    b.clone().addScaledVector(new THREE.Vector3().copy(start.forward), -reach),
    b,
  );
  const length = curve.getLength();
  const up = new THREE.Vector3(0, 1, 0);
  return Array.from({ length: 41 }, (_, i) => {
    const t = i / 40;
    const forward = curve.getTangentAt(t);
    return {
      ...start,
      s: asMeters(t * length),
      width: asMeters(THREE.MathUtils.lerp(end.width, start.width, t)),
      position: curve.getPointAt(t),
      forward,
      right: forward.clone().cross(up).normalize(),
    };
  });
};

export const addSupports = (group: THREE.Group, track: CompiledTrack) => {
  const stone = createAnimeToonMaterial(0x78838d);
  const cap = createAnimeToonMaterial(0xd3c3a6);
  const moss = createAnimeToonMaterial(0x638347);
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

  const planter = (x: number, y: number, z: number) => {
    base(x, y - 0.16, z, 2.25);
    const bed = new THREE.Mesh(top, moss);
    bed.position.set(x, y - 0.18, z);
    bed.scale.set(1.96, 1, 1.96);
    group.add(bed);
    for (let i = 0; i < 3; i++) {
      const ledge = new THREE.Mesh(top, cap);
      ledge.position.set(x, y - 1.15 - 1.5 * i, z);
      const radius = 2.22 + 0.05 * i;
      ledge.scale.set(radius, 0.45, radius);
      group.add(ledge);
    }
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
    piers(track.biome === 'sunset_harbor'
      ? track.samples
      : track.samples.filter((s) => s.t < 0.12 || s.t > 0.69));
  }
  return { base, piers, planter };
};
