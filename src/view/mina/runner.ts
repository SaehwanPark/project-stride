import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AthleteFrame } from '../athlete-cue';
import { createProbe } from '../athlete-probe';
import { FIGURE_LAYER, type FigureLight } from '../figure-light';
import { panel } from '../rival/bind';
import { ground } from '../rival/ground';
import { palette } from '../rival/palette';
import { WATER_LAYER } from '../water-reflection';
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
    const surface = palette(name, kind, light);
    if (kind === 'sheer') {
      surface.side = THREE.DoubleSide;
      surface.forceSinglePass = true;
    }
    part.material = surface;
  }
  materials.forEach((m) => m.dispose());
  const shoes = new Map([[shoe, panel(root, shoe)]]);
  // M02 already sweeps the foot back. Unload over the last stamp and
  // introduce upward speed progressively as the keyed FK arc takes over.
  const contact = ground(root, shoes, 'direct', (gap) => ({
    forward: 0,
    lift: gap * (0.58 + 19 * gap),
  }));
  const probe = createProbe(root, shoes, 0.273);
  const motion = stride(glb);
  const face = panel(root, 'Face').morphTargetInfluences!;
  let state: Readonly<Record<string, number>> | undefined;
  return {
    root,
    probe: {
      ...probe,
      read: () => ({
        ...probe.read(),
        rivalModel: { edition, shoe, source: root.userData.source, ...state },
      }),
    },
    pose(frame: AthleteFrame) {
      const beat = rhythm(frame);
      const weights = motion.sample(frame, beat);
      contact(frame);
      state = {
        ...weights,
        smile: face[0]!,
        resolve: face[1]!,
        joy: face[2]!,
        speed: frame.speed * frame.track.metric.scale,
        after: frame.runner.afterLineSec ?? 0,
      };
      probe.update(frame, weights.running);
    },
    dispose() {
      motion.release();
      release();
    },
  };
}
