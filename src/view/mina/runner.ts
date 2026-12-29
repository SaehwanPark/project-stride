import type * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AthleteFrame } from '../athlete-cue';
import { createProbe } from '../athlete-probe';
import { FIGURE_LAYER, type FigureLight } from '../figure-light';
import { panel } from '../rival/bind';
import { ground } from '../rival/ground';
import { palette } from '../rival/palette';
import { WATER_LAYER } from '../water-reflection';
import { breath } from './breath';
import { rhythm } from './rhythm';
import { edition, paint, shoe } from './slot';
import { stride } from './stride';

export function dressMina(glb: GLTF, release: () => void, light?: FigureLight) {
  const root = glb.scene;
  root.updateMatrixWorld(true);
  root.traverse((ob) => ob.layers.enable(WATER_LAYER));
  const materials = new Set<THREE.Material>();
  for (const [name, kind] of Object.entries(paint)) {
    const part = panel(root, name);
    materials.add(part.material as THREE.MeshStandardMaterial);
    if (light && kind !== 'detail' && kind !== 'sheer') part.layers.enable(FIGURE_LAYER);
    part.castShadow = kind !== 'sheer';
    part.frustumCulled = false;
    part.material = palette(name, kind, light);
  }
  materials.forEach((m) => m.dispose());
  const shoes = new Map([[shoe, panel(root, shoe)]]);
  const contact = ground(root, shoes);
  const probe = createProbe(root, shoes, 0.191);
  const motion = stride(glb);
  const express = breath(root);
  let state: Readonly<Record<string, number>> | undefined;
  return {
    root,
    probe: {
      ...probe,
      read: () => ({ ...probe.read(), rivalModel: { edition, shoe, ...state } }),
    },
    pose(frame: AthleteFrame) {
      const beat = rhythm(frame);
      motion.sample(frame, beat);
      const face = express(frame, beat);
      contact(frame);
      const { checking, running, air, easeOff, gather, rest, spent, bank } = beat;
      state = {
        checking,
        running,
        air,
        easeOff,
        gather,
        rest,
        spent,
        bank,
        brace: beat.look.close,
        ...face,
      };
      probe.update(frame, running);
    },
    dispose() {
      motion.release();
      release();
    },
  };
}
