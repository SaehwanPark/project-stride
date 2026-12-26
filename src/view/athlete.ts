import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { type AthleteFrame, firstStep, launchSeconds } from './athlete-cue';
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
    const clip = glb.animations.find((item) => item.name === 'Rake');
    const firstKey = clip?.tracks[0]?.times[0];
    const prepare = glb.animations.find((item) => item.name === 'Start');
    if (!shoes || !clip || !prepare || firstKey === undefined || !root.getObjectByName('Head')) {
      release(root);
      return null;
    }
    const scene = root;
    const mixer = new THREE.AnimationMixer(scene);
    const cycle = mixer.clipAction(clip).play();
    const intro = mixer.clipAction(prepare).play();
    const initial = prepare.tracks[0]?.times[0] ?? 0;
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

    const expression = createExpression(root);
    const correct = createMuscleKeys(root);
    const hair = createHair(root);
    const probe = createProbe(root, shoes);
    let current: THREE.SkinnedMesh | undefined;
    return {
      root: scene,
      probe,
      pose(frame) {
        const {
          cue,
          phase,
          time,
          runner: { shoeId: shoe },
        } = frame;
        if (current?.name !== shoe) {
          if (current) current.visible = false;
          current = shoes.get(shoe);
          if (current) current.visible = true;
        }
        const launch = firstStep(phase);
        const fade =
          cue === 'launch'
            ? THREE.MathUtils.smoothstep(launch, 1.168, 1.294)
            : Number(cue === 'run');
        intro.time =
          initial +
          (cue === 'grid'
            ? Math.min(launchSeconds, time)
            : cue === 'launch'
              ? launchSeconds + launch
              : 0);
        intro.weight = 1 - fade;
        cycle.time = firstKey + (phase % 1) * (clip.duration - firstKey);
        cycle.weight = fade;
        mixer.update(0);
        correct(expression(frame));
        hair(frame);
        probe.update(frame, fade);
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
