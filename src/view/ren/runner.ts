import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AthleteFrame } from '../athlete-cue';
import { createProbe } from '../athlete-probe';
import { FIGURE_LAYER, type FigureLight } from '../figure-light';
import { bone, panel } from '../rival/bind';
import { ground } from '../rival/ground';
import { palette } from '../rival/palette';
import { WATER_LAYER } from '../water-reflection';
import { edition, paint, shoe } from './slot';
import { strideRen } from './stride';

export function dressRen(glb: GLTF, release: () => void, light?: FigureLight) {
  const root = glb.scene;
  root.updateMatrixWorld(true);
  root.traverse((o) => o.layers.enable(WATER_LAYER));
  for (const [name, kind] of Object.entries(paint)) {
    const mesh = panel(root, name);
    const original = mesh.material as THREE.MeshStandardMaterial;
    if (light && kind !== 'detail' && kind !== 'sheer') mesh.layers.enable(FIGURE_LAYER);
    mesh.frustumCulled = false;
    mesh.castShadow = kind !== 'sheer';
    const surface = palette(name, kind, light);
    if (kind === 'sheer') {
      // The petals and fan are open sheets. Their reverse sides appear
      // between the binding and the knee as the free edges turn over.
      surface.side = THREE.DoubleSide;
      surface.forceSinglePass = true;
      // Keep the lilac outer skirt over the darker inner layer.
      mesh.renderOrder = name === 'Outer' ? 2 : 1;
    }
    mesh.material = surface;
    original.dispose();
  }
  const shoes = new Map([[shoe, panel(root, shoe)]]);
  const groundFeet = ground(root, shoes, 'direct', (gap) => ({
    // As the heel rises the ball moves aft under the keyed ankle.
    // Carry the pivot across that short roll before unloading the toe.
    forward: gap * 1.35,
    lift: gap * (0.54 + 18 * gap),
  }));
  // Below the last stamp threshold the stored contact belongs to an
  // earlier stride. Hand the legs back to the keyed two-foot plant.
  const pelvis = bone(root, 'Pelvis');
  const position = new THREE.Vector3();
  const legs = ['L', 'R'].flatMap((side) =>
    ['Thigh', 'Shin', 'Foot', 'Toe'].map((name) => ({
      joint: bone(root, name + side),
      rotation: new THREE.Quaternion(),
    })),
  );
  const contact = (frame: AthleteFrame, settled: number) => {
    if (!settled || frame.cue === 'idle') {
      groundFeet(frame);
      root.position.y += 0.0015 * settled;
      return;
    }
    position.copy(pelvis.position);
    for (const { joint, rotation } of legs) rotation.copy(joint.quaternion);
    groundFeet(frame);
    root.position.y += 0.0015 * settled;
    pelvis.position.lerp(position, settled);
    for (const { joint, rotation } of legs) joint.quaternion.slerp(rotation, settled);
  };
  const probe = createProbe(root, shoes, 0.283);
  const motion = strideRen(glb);
  const expression = panel(root, 'Face').morphTargetInfluences!;
  let state: Readonly<Record<string, number>> | undefined;
  return {
    root,
    probe: {
      ...probe,
      read: () => ({
        ...probe.read(),
        rivalModel: {
          edition,
          shoe,
          source: root.userData.source,
          action: root.userData.action,
          ...state,
        },
      }),
    },
    pose(frame: AthleteFrame) {
      const weights = motion.sample(frame);
      contact(frame, weights.settled);
      state = {
        ...weights,
        focus: expression[0]!,
        smile: expression[1]!,
        breath: expression[2]!,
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
