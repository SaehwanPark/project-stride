import type * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createProbe } from '../athlete-probe';
import type { AthleteFrame } from '../athlete-cue';
import { FIGURE_LAYER, type FigureLight } from '../figure-light';
import { WATER_LAYER } from '../water-reflection';
import { panel } from '../rival/bind';
import { ground } from '../rival/ground';
import { palette } from '../rival/palette';
import { performance } from './pose';
import { expression, secondary } from './expression';
import { intent } from './intent';
import { edition, paletteMap, shoe } from './slot';

export function dressAoi(
  { scene: root, animations }: GLTF,
  release: () => void,
  light?: FigureLight,
) {
  root.updateMatrixWorld(true);
  root.traverse((ob) => ob.layers.enable(WATER_LAYER));
  for (const [name, kind] of Object.entries(paletteMap)) {
    const part = panel(root, name);
    if (light && kind !== 'detail') part.layers.enable(FIGURE_LAYER);
    part.castShadow = true;
    part.frustumCulled = false;
    const previous = part.material as THREE.MeshStandardMaterial;
    part.material = palette(name, kind, light);
    previous.dispose();
  }
  const rack = new Map([[shoe, panel(root, shoe)]]);
  const probe = createProbe(root, rack, 0.218);
  const motion = performance(root, animations);
  const anchor = ground(root, rack);
  const features = expression(root);
  const flow = secondary(root);
  let sample:
    | { eyes: number; breath: number; blink: number; air: number; brace: number; running: number }
    | undefined;
  return {
    root,
    probe: {
      ...probe,
      read: () => ({ ...probe.read(), rivalModel: { edition, shoe, ...sample } }),
    },
    pose(frame: AthleteFrame) {
      const response = intent(frame);
      const running = motion.pose(frame, response);
      const look = features(frame, response, running);
      flow(response, frame);
      anchor(frame);
      sample = { ...look, air: response.air, brace: response.pass.brace, running };
      probe.update(frame, running);
    },
    dispose() {
      motion.dispose();
      release();
    },
  };
}
