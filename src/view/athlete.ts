import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { ShoeId } from '@shared/index';
import { shoeModels } from './shoes';
import { paintAthlete } from './athlete-paint';
import { WATER_LAYER } from './water-reflection';

export interface Athlete {
  readonly root: THREE.Group;
  pose(speed: number, phase: number, shoe: ShoeId): void;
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
  const [runner, library] = await Promise.allSettled([
    loader.loadAsync('/assets/characters/01.glb'),
    loader.loadAsync('/assets/characters/shoes.glb'),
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
    const clip = glb.animations.find((item) => item.name === 'Rake');
    const firstKey = clip?.tracks[0]?.times[0];
    if (!shoes || !clip || firstKey === undefined || !root.getObjectByName('Head')) {
      release(root);
      return null;
    }
    const scene = root;
    const mixer = new THREE.AnimationMixer(scene);
    const cycle = mixer.clipAction(clip);
    scene.traverse((part) => {
      part.layers.enable(WATER_LAYER);
      if (!(part instanceof THREE.SkinnedMesh)) return;
      part.castShadow = true;
      part.frustumCulled = false;
      const material = part.material;
      if (material instanceof THREE.MeshStandardMaterial) {
        part.material = paintAthlete(material);
        material.dispose();
      }
    });

    let current: THREE.SkinnedMesh | undefined;
    return {
      root: scene,
      pose(speed, phase, shoe) {
        if (current?.name !== shoe) {
          if (current) current.visible = false;
          current = shoes.get(shoe);
          if (current) current.visible = true;
        }
        if (speed <= 0) {
          if (cycle.isRunning()) cycle.stop();
          return;
        }
        cycle.play();
        mixer.setTime(firstKey + (phase % 1) * (clip.duration - firstKey));
      },
      dispose() {
        mixer.stopAllAction();
        mixer.uncacheRoot(scene);
        release(scene);
      },
    };
  } catch {
    release(root);
    return null;
  } finally {
    release(library.value.scene);
  }
};
