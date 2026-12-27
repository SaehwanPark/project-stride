import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { castModels, type AthleteFrame, type AthleteModel } from './athlete-cue';
import { createBody } from './athlete-body';
import { createFinishMotion } from './athlete-finish';
import { createHandSwing } from './athlete-hand';
import { createFatigue } from './athlete-fatigue';
import { createEffort } from './athlete-effort';
import { rhythmFor } from './athlete-rhythm';
import { createAnswer } from './athlete-answer';
import { createDraft } from './athlete-draft';
import { createCorner } from './athlete-corner';
import { soleController } from './athlete-contact';
import { createStride } from './athlete-stride';
import { createMuscleKeys } from './athlete-muscle';
import { createProbe } from './athlete-probe';
import { createHair } from './athlete-hair';
import { createHem } from './athlete-hem';
import { createExpression } from './athlete-expression';
import { shoeModels } from './shoes';
import { paintAthlete } from './athlete-paint';
import { createFigureLight, FIGURE_LAYER, type FigureLight } from './figure-light';
import { WATER_LAYER } from './water-reflection';

interface Athlete {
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
        // The print belongs to this athlete. The leaf map belongs to the course.
        const atlas = material.uniforms.atlas?.value;
        if (atlas instanceof THREE.Texture) textures.add(atlas);
      } else if (material instanceof THREE.MeshStandardMaterial && material.map) {
        textures.add(material.map);
      }
      material.dispose();
    }
  });
  for (const texture of textures) texture.dispose();
  for (const rig of rigs) rig.dispose();
};

// The new skin keeps the exported JOINTS order, using the athlete's
// actual rest knee. The shoe palette itself belongs to this athlete.
const mountShoes = (root: THREE.Group, library: THREE.Group) => {
  root.updateMatrixWorld(true);
  const rack = new Map<string, THREE.SkinnedMesh>();
  let skin: THREE.Skeleton | undefined;
  for (const name of shoeModels) {
    const source = library.getObjectByName(name);
    if (
      !(source instanceof THREE.SkinnedMesh) ||
      !(source.material instanceof THREE.MeshStandardMaterial)
    )
      return null;
    if (!skin) {
      const bones: THREE.Bone[] = [];
      for (const link of source.skeleton.bones) {
        const bone = root.getObjectByName(link.name);
        if (!(bone instanceof THREE.Bone)) return null;
        bones.push(bone);
      }
      skin = new THREE.Skeleton(bones);
    }
    const part = source.clone(false);
    part.geometry = source.geometry.clone();
    const material = source.material.clone();
    if (material.map) material.map = material.map.clone();
    part.material = material;
    part.bind(skin, source.bindMatrix);
    part.visible = false;
    root.add(part);
    rack.set(name, part);
  }
  return rack;
};

const dress = (
  glb: GLTF,
  library: THREE.Group,
  model: AthleteModel,
  light?: FigureLight,
): Athlete | null => {
  const root = glb.scene;
  try {
    const shoes = mountShoes(root, library);
    const mixer = new THREE.AnimationMixer(root);
    const sample = createStride(root, mixer, glb.animations);
    const head = root.getObjectByName('Head');
    if (!shoes || !sample || !head || root.getObjectByName('Pelvis')?.parent?.name !== model) {
      release(root);
      return null;
    }
    const crownOffset = head.getWorldPosition(new THREE.Vector3()).y - 1.42;
    root.traverse((part) => {
      part.layers.enable(WATER_LAYER);
      if (!(part instanceof THREE.SkinnedMesh)) return;
      if (light) part.layers.enable(FIGURE_LAYER);
      part.castShadow = true;
      part.frustumCulled = false;
      const material = part.material;
      if (material instanceof THREE.MeshStandardMaterial) {
        part.material = paintAthlete(material, crownOffset, model, light);
        material.dispose();
      }
    });

    const rhythm = rhythmFor(model);
    const expression = createExpression(root, model, rhythm?.face);
    const correct = createMuscleKeys(root, model);
    const hair = createHair(root, model);
    const hem = createHem(root, model);
    const body = createBody(root);
    const corner = createCorner(body);
    const draft = createDraft(root, body);
    const answer = createAnswer(body, rhythm?.pass);
    const effort = createEffort(body);
    const fatigue = createFatigue(body);
    const finish = createFinishMotion(body, model);
    const swing = createHandSwing(root, body, model);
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
        const reply = answer(frame);
        const force = effort(frame);
        const load = fatigue(frame);
        const reaction = finish(frame);
        swing(frame, fade);
        contact(frame);
        correct(expression(frame, wind, force, load, reaction, reply), frame, force);
        const air = hair(frame, wind.shelter, force, load.drag);
        hem(frame, air);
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
  }
};

const numbers = castModels.map((_, i) => String(i + 1).padStart(2, '0'));

export interface Cast {
  readonly light: FigureLight;
  readonly personalBest: Athlete | null;
  get(id: string): Athlete | undefined;
  remove(id: string): void;
  dispose(): void;
}

export const loadCast = async (): Promise<Cast | null> => {
  const loader = new GLTFLoader();
  let personal: Promise<GLTF | null> = Promise.resolve(null);
  const load = async (key: string) => {
    const get = async (cache: RequestCache) => {
      const response = await fetch('/assets/characters/' + key + '.glb', {
        cache,
        // All eight models share the same connection during the opening.
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error('Runner asset unavailable');
      const bytes = await response.arrayBuffer();
      const path = '/assets/characters/';
      const glb = await loader.parseAsync(bytes, path);
      // Same source bytes, independent armature, action mixer and shoe palette.
      if (key === '01') personal = loader.parseAsync(bytes, path).catch(() => null);
      return glb;
    };
    // Retry only the damaged part. No late replacements during a race.
    return get('default').catch(() => get('reload'));
  };
  const [library, ...runners] = await Promise.allSettled([load('shoes'), ...numbers.map(load)]);
  const previous = await personal;
  if (library?.status !== 'fulfilled') {
    if (previous) release(previous.scene);
    for (const runner of runners) if (runner.status === 'fulfilled') release(runner.value.scene);
    return null;
  }
  const cast = new Map<string, Athlete>();
  const light = createFigureLight();
  runners.forEach((result, index) => {
    if (result.status !== 'fulfilled') return;
    const model = castModels[index];
    if (!model) {
      release(result.value.scene);
      return;
    }
    const athlete = dress(result.value, library.value.scene, model, light);
    if (athlete) cast.set(index ? 'rival_' + index : 'player', athlete);
  });
  const personalBest = previous && dress(previous, library.value.scene, castModels[0]);
  release(library.value.scene);
  return {
    personalBest,
    light,
    get(id) {
      return cast.get(id);
    },
    remove(id) {
      cast.get(id)?.dispose();
      cast.delete(id);
    },
    dispose() {
      personalBest?.dispose();
      for (const athlete of cast.values()) athlete.dispose();
      cast.clear();
      light.dispose();
    },
  };
};
