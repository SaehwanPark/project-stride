import * as THREE from 'three';
import { createZoneWake, type ZoneWake } from './zone-wake';

const shape = (line: number, side: number) => {
  const p: number[] = [],
    c: number[] = [],
    faces: number[] = [];
  const rows = 27;
  // One sharp core with a soft edge. The higher slingshot filament breaks off earlier.
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const x = 0.209 + 0.06 * line + 0.414 * t + 0.163 * Math.sin(t * 3.7);
    const y =
      0.135 +
      (0.33 + 0.172 * line) * (1 - t) ** 3 +
      (0.073 + 0.037 * line) * Math.sin(Math.PI * t * 1.15);
    const z = -0.101 - 0.18 * line - t * (2.17 - 0.29 * line);
    const taper = (1 - t) ** 0.8 * (1 - Math.exp(-t * 14));
    const b = taper * (line === 0 ? 0.026 : 0.012);
    for (const k of [-2.8, -0.78, 0, 0.78, 2.8]) {
      p.push(side * (x + k * b), y + k * b, z);
      const h = Math.abs(k);
      const luminance = h < 1 ? 1.12 : 0.79;
      const feather = h > 1 ? 0 : h === 0 ? 1 : 0.46;
      c.push(luminance, luminance, luminance, feather * (1 - 0.82 * t * t));
    }
    for (let n = 0; n < 4 && j < rows; n++) {
      const a = j * 5 + n;
      faces.push(a, a + 1, a + 5, a + 5, a + 1, a + 6);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 4));
  geo.setIndex(faces);
  return geo;
};

const wakeMaterial = () =>
  new THREE.MeshBasicMaterial({
    name: 'Slip',
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    transparent: true,
    forceSinglePass: true,
    depthWrite: false,
    vertexColors: true,
    // Keep the wake behind every painted runner, even on the far side of a pass.
    stencilWrite: true,
    stencilWriteMask: 0,
    stencilRef: 1,
    stencilFunc: THREE.NotEqualStencilFunc,
  });

export const createWake = (root: THREE.Group) => {
  const warm = new THREE.Group();
  const streaks = Array.from({ length: 4 }, (_, i) => {
    const line = new THREE.Mesh(shape(i >> 1, i % 2 ? 1 : -1), wakeMaterial());
    warm.add(line);
    return line;
  });
  const zone = createZoneWake(root);
  const mist = new THREE.Mesh(zone.geometry, wakeMaterial());
  warm.visible = mist.visible = false;
  root.add(warm, mist);
  const paint = (
    state: ZoneWake | 'spurt' | 'slingshot' | null,
    phase: number,
    reduce: boolean,
    secondary = false,
  ) => {
    warm.visible = state === 'spurt' || state === 'slingshot';
    mist.visible = false;
    if (!state) return;
    if (typeof state === 'object') {
      mist.visible = state.release > 0 && state.remainingTicks !== 0;
      mist.scale.set(secondary ? 0.83 : 1, 1, secondary ? 0.49 : 1);
      mist.material.opacity = secondary ? 0.62 : 1;
      if (mist.visible) zone.paint(state, phase, reduce);
      return;
    }
    const kick = state === 'spurt';
    // In 01's chase view keep each passing cue within its own lane.
    // Long paired arcs otherwise meet above the following runner's head.
    warm.scale.set(secondary ? 0.64 : 1, secondary ? 0.72 : 1, secondary ? 0.36 : 1);
    const swing = reduce ? 0 : Math.sin(phase * Math.PI * 2 + 0.33);
    for (const [i, m] of streaks.entries()) {
      const line = i >> 1;
      m.visible = line === 0 || (!kick && !secondary);
      if (!m.visible) continue;
      const thrust = i % 2 ? swing : -swing;
      const length = kick ? 0.426 + 0.086 * thrust : 0.59 + 0.093 * thrust;
      m.scale.set(0.89, kick ? 0.88 : 0.78, length * (reduce ? 0.66 : 1));
      m.material.color.setHex(kick ? 0xff7131 : line === 1 ? 0xffeda1 : 0xffbf37);
      const light = secondary ? 0.38 + 0.23 * thrust : 0.74 + 0.22 * thrust;
      m.material.opacity = light * (reduce ? 0.53 : 1);
    }
  };
  const dispose = () => {
    for (const m of [...streaks, mist]) {
      m.geometry.dispose();
      m.material.dispose();
    }
  };
  return { paint, dispose };
};
