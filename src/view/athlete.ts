import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AthleteFrame } from './athlete-cue';
import { createBody } from './athlete-body';
import { createFinishMotion } from './athlete-finish';
import { createHandSwing } from './athlete-hand';
import { createFatigue } from './athlete-fatigue';
import { createEffort } from './athlete-effort';
import { createDraft } from './athlete-draft';
import { createCorner } from './athlete-corner';
import { soleController } from './athlete-contact';
import { createStride } from './athlete-stride';
import { createMuscleKeys } from './athlete-muscle';
import { createProbe } from './athlete-probe';
import { createHair } from './athlete-hair';
import { createExpression } from './athlete-expression';
import { shoeModels } from './shoes';
import { paintAthlete } from './athlete-paint';
import { WATER_LAYER } from './water-reflection';

export interface Athlete {
  readonly root: THREE.Group;
  readonly probe: ReturnType<typeof createProbe>;
  pose(frame: AthleteFrame): void;
  dispose(): void;
}

// A GLB owns its textures, skin palettes and geometry. The surrounding race
// scene, including its environment map, outlives this instance.
const release = (root: THREE.Group): void => {
  root.removeFromParent();
  const textures = new Set<THREE.Texture>();
  const rigs = new Set<THREE.Skeleton>();
  root.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    if (part instanceof THREE.SkinnedMesh) rigs.add(part.skeleton);
    part.geometry.dispose();
    const materials = Array.isArray(part.material) ? part.material : [part.material];
    for (const material of materials) {
      if (material instanceof THREE.ShaderMaterial) {
        for (const uniform of Object.values(material.uniforms)) {
          if (uniform.value instanceof THREE.Texture) textures.add(uniform.value);
        }
      } else if (material instanceof THREE.MeshStandardMaterial && material.map) {
        textures.add(material.map);
      }
      material.dispose();
    }
  });
  for (const texture of textures) texture.dispose();
  for (const rig of rigs) rig.dispose();
};

// The shoes use the same rest feet but a separate six-bone skin. Relink the
// palette in exported order to keep the JOINTS indices and the bind matrices.
const mountShoes = (root: THREE.Group, library: THREE.Group) => {
  const pairs = shoeModels.map((name) => library.getObjectByName(name));
  const first = pairs[0];
  if (!(first instanceof THREE.SkinnedMesh)) return null;
  const bones: THREE.Bone[] = [];
  for (const link of first.skeleton.bones) {
    const bone = root.getObjectByName(link.name);
    if (!(bone instanceof THREE.Bone)) return null;
    bones.push(bone);
  }
  const skin = new THREE.Skeleton(bones, first.skeleton.boneInverses);
  const rack = new Map<string, THREE.SkinnedMesh>();
  for (const part of pairs) {
    if (!(part instanceof THREE.SkinnedMesh)) return null;
    part.bind(skin, part.bindMatrix);
    root.add(part);
    part.visible = false;
    rack.set(part.name, part);
  }
  return rack;
};

export const loadAthlete = async (): Promise<Athlete | null> => {
  const loader = new GLTFLoader();
  const load = async (path: string) => {
    const get = async (cache: RequestCache) => {
      const response = await fetch(path, { cache, signal: AbortSignal.timeout(3000) });
      if (!response.ok) throw new Error('Runner asset unavailable');
      return loader.parseAsync(await response.arrayBuffer(), '/assets/characters/');
    };
    // Keep the good half. A bad response should never reveal the bind pose or
    // replace the runner once the player has started to drive.
    return get('default').catch(() => get('reload'));
  };
  const [runner, library] = await Promise.allSettled([
    load('/assets/characters/01.glb'),
    load('/assets/characters/shoes.glb'),
  ]);
  if (runner.status !== 'fulfilled' || library.status !== 'fulfilled') {
    if (runner.status === 'fulfilled') release(runner.value.scene);
    if (library.status === 'fulfilled') release(library.value.scene);
    return null;
  }
  const glb = runner.value;
  const root = glb.scene;
  try {
    const shoes = mountShoes(root, library.value.scene);
    const mixer = new THREE.AnimationMixer(root);
    const sample = createStride(root, mixer, glb.animations);
    const head = root.getObjectByName('Head');
    if (!shoes || !sample || !head) {
      release(root);
      return null;
    }
    const crownOffset = head.getWorldPosition(new THREE.Vector3()).y - 1.42;
    root.traverse((part) => {
      part.layers.enable(WATER_LAYER);
      if (!(part instanceof THREE.SkinnedMesh)) return;
      part.castShadow = true;
      part.frustumCulled = false;
      const material = part.material;
      if (material instanceof THREE.MeshStandardMaterial) {
        part.material = paintAthlete(material, crownOffset);
        material.dispose();
      }
    });

    const expression = createExpression(root);
    const correct = createMuscleKeys(root);
    const hair = createHair(root);
    const body = createBody(root);
    const corner = createCorner(body);
    const draft = createDraft(root, body);
    const effort = createEffort(body);
    const fatigue = createFatigue(body);
    const finish = createFinishMotion(body);
    const swing = createHandSwing(root, body);
    const contact = soleController(root, shoes);
    const probe = createProbe(root, shoes);
    let current: THREE.SkinnedMesh | undefined;
    return {
      root,
      probe,
      pose(frame) {
        const shoe = frame.runner.shoeId;
        if (current?.name !== shoe) {
          if (current) current.visible = false;
          current = shoes.get(shoe);
          if (current) current.visible = true;
        }
        const fade = sample(frame);
        corner(frame);
        const wind = draft(frame);
        const force = effort(frame);
        const load = fatigue(frame);
        const reaction = finish(frame);
        swing(frame, fade);
        contact(frame);
        correct(expression(frame, wind, force, load, reaction));
        hair(frame, wind.shelter, force, load.drag);
        probe.update(frame, fade);
      },
      dispose() {
        mixer.stopAllAction();
        mixer.uncacheRoot(root);
        release(root);
      },
    };
  } catch {
    release(root);
    return null;
  } finally {
    release(library.value.scene);
  }
};
