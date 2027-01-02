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
import { strideKai } from './stride';

export function dressKai(glb: GLTF, release: () => void, light?: FigureLight) {
  const root = glb.scene;
  root.updateMatrixWorld(true);
  root.traverse((o) => o.layers.enable(WATER_LAYER));
  for (const [name, kind] of Object.entries(paint)) {
    const mesh = panel(root, name);
    const original = mesh.material as THREE.MeshStandardMaterial;
    if (light && kind !== 'detail') mesh.layers.enable(FIGURE_LAYER);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    // The source's generated pattern pixels are already linear, not sRGB.
    const atlas = original.map ?? undefined;
    if (atlas) {
      atlas.colorSpace = THREE.NoColorSpace;
      atlas.needsUpdate = true;
    }
    const surface = palette(name, kind, light, atlas);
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
    ['Thigh', 'Shin', 'Knee', 'Foot', 'Toe'].map((name) => ({
      joint: bone(root, name + side),
      rotation: new THREE.Quaternion(),
    })),
  );
  const knees = ['L', 'R'].map((side) => ({
    shin: bone(root, 'Shin' + side),
    helper: bone(root, 'Knee' + side),
    before: new THREE.Quaternion(),
  }));
  const delta = new THREE.Quaternion(),
    half = delta.clone();
  const support = (frame: AthleteFrame) => {
    for (const k of knees) k.before.copy(k.shin.quaternion);
    groundFeet(frame);
    for (const k of knees) {
      delta.copy(k.shin.quaternion).multiply(k.before.invert());
      k.helper.quaternion.premultiply(half.identity().slerp(delta, 0.5));
    }
  };
  const contact = (frame: AthleteFrame, settled: number) => {
    if (!settled || frame.cue === 'idle') {
      support(frame);
      root.position.y += 0.0015 * settled;
      return;
    }
    position.copy(pelvis.position);
    for (const { joint, rotation } of legs) rotation.copy(joint.quaternion);
    support(frame);
    root.position.y += 0.0015 * settled;
    pelvis.position.lerp(position, settled);
    for (const { joint, rotation } of legs) joint.quaternion.slerp(rotation, settled);
  };
  const probe = createProbe(root, shoes, 0.365);
  const motion = strideKai(glb);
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
        focus: expression[2]!,
        smile: expression[0]!,
        breath: expression[3]!,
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
