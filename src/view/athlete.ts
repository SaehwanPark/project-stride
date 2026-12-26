import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { paintAthlete } from './athlete-paint';
import { WATER_LAYER } from './water-reflection';

export interface Athlete {
  readonly root: THREE.Group;
  pose(speed: number, phase: number): void;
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

export const loadAthlete = async (): Promise<Athlete | null> => {
  let root: THREE.Group | undefined;
  try {
    const glb = await new GLTFLoader().loadAsync('/assets/characters/01.glb');
    root = glb.scene;
    const clip = glb.animations.find((item) => item.name === 'Rake');
    const firstKey = clip?.tracks[0]?.times[0];
    if (!clip || firstKey === undefined || !root.getObjectByName('Head')) {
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

    return {
      root: scene,
      pose(speed, phase) {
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
    if (root) release(root);
    return null;
  }
};
