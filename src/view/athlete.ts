import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { dressIsol } from './isol/runner';
import { accepts, fieldAthlete } from './rival/field';
import { yuzu } from './yuzu/slot';
import { strideYuzu } from './yuzu/stride';
import { sora } from './sora/slot';
import { strideSora } from './sora/stride';
import { kai } from './kai/slot';
import { strideKai } from './kai/stride';
import { ren } from './ren/slot';
import { strideRen } from './ren/stride';
import { dressMina } from './mina/runner';
import { edition as minaEdition, matchesMina } from './mina/slot';
import { dressAoi } from './aoi/runner';
import { edition as aoiEdition, matchesAoi } from './aoi/slot';
import { edition, isField } from './isol/slot';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  castModels,
  playerSlot,
  type CastSlot,
  type AthleteFrame,
  type AthleteModel,
} from './athlete-cue';
import { createBody } from './athlete-body';
import { createRebound } from './athlete-rebound';
import { createFinishMotion } from './athlete-finish';
import { createArmReturn } from './athlete-return';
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
import { createExpression, expressionKeys } from './athlete-expression';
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
    if (model === 'Iseol') return dressIsol(glb, () => release(root), light);
    if (model === 'Yuzu') return fieldAthlete(yuzu, glb, strideYuzu, () => release(root), light);
    if (model === 'Sora') return fieldAthlete(sora, glb, strideSora, () => release(root), light);
    if (model === 'Kai') return fieldAthlete(kai, glb, strideKai, () => release(root), light);
    if (model === 'Ren') return fieldAthlete(ren, glb, strideRen, () => release(root), light);
    if (model === 'Mina') return dressMina(glb, () => release(root), light);
    if (model === 'Aoi') return dressAoi(glb, () => release(root), light);
    const shoes = mountShoes(root, library);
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
    const rebound = createRebound(body, model);
    const corner = createCorner(body);
    const draft = createDraft(root, body);
    const answer = createAnswer(body, rhythm?.pass);
    const effort = createEffort(body);
    const fatigue = createFatigue(body);
    const finish = createFinishMotion(body, model);
    const recover = createArmReturn(root, body, model);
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
        rebound(frame);
        corner(frame);
        const wind = draft(frame);
        const reply = answer(frame);
        const force = effort(frame);
        const load = fatigue(frame);
        const reaction = finish(frame);
        const fingers = recover(frame);
        swing(frame, fade);
        contact(frame);
        correct(expression(frame, wind, force, load, reaction, reply), frame, force, fingers);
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
  } catch (reason) {
    if (model === 'Yuzu') console.warn('Could not bind the 07 field model', reason);
    if (model === 'Sora') console.warn('Could not bind the 06 field model', reason);
    if (model === 'Kai') console.warn('Could not bind the 05 field model', reason);
    if (model === 'Ren') console.warn('Could not bind the 04 field model', reason);
    if (model === 'Mina') console.warn('Could not bind the 03 field model', reason);
    if (model === 'Aoi') console.warn('Could not bind the 02 field model', reason);
    if (model === 'Iseol') console.warn('Could not bind the 01 field model', reason);
    release(root);
    return null;
  }
};

// A cached GLB can parse successfully and still belong to an earlier rig.
// Check the slot before mounting shoes or creating the personal-best copy.
const matchesSlot = ({ scene, animations }: GLTF, { model }: CastSlot) => {
  if (scene.getObjectByName('Pelvis')?.parent?.name !== model) return false;
  if (model === 'Iseol') return isField({ scene, animations });
  if (model === 'Yuzu') return accepts(yuzu, { scene, animations });
  if (model === 'Sora') return accepts(sora, { scene, animations });
  if (model === 'Kai') return accepts(kai, { scene, animations });
  if (model === 'Ren') return accepts(ren, { scene, animations });
  if (model === 'Mina') return matchesMina({ scene, animations });
  if (model === 'Aoi') return matchesAoi({ scene, animations });
  const joints = ['Head', 'Tail3', 'BowL', 'BowR', 'HemL', 'HemR', 'EdgeL', 'EdgeR'];
  if (!joints.every((name) => scene.getObjectByName(name) instanceof THREE.Bone)) return false;
  const layers = new Set(['Complexion', 'Eyes', 'InkPalate', 'Fringe', 'Suit', 'Yoke', 'Flaps']);
  scene.traverse((part) => {
    if (
      !(part instanceof THREE.SkinnedMesh) ||
      !(part.material instanceof THREE.MeshStandardMaterial)
    )
      return;
    const { name, map } = part.material;
    if ((name === 'Eyes' || name === 'Suit' || name === 'Shorts') && !map) return;
    if (
      name === 'Complexion' &&
      !expressionKeys.every((k) => part.morphTargetDictionary?.[k] !== undefined)
    )
      return;
    layers.delete(name);
  });
  return (
    layers.size === 0 &&
    ['Start', 'Piston', 'Drive', 'Sprint'].every((name) =>
      animations.some((clip) => clip.name === name && clip.tracks.length),
    )
  );
};

export interface Cast {
  readonly light: FigureLight;
  readonly personalBest: Athlete | null;
  readonly standIns: readonly string[];
  get(id: string): Athlete | undefined;
  remove(id: string): void;
  dispose(): void;
}

export const loadCast = async (
  onLoaded?: (count: number, total: number) => void,
): Promise<Cast | null> => {
  let loaded = 0;
  const total = castModels.length + 1;
  onLoaded?.(loaded, total);
  const revisions: Readonly<Record<string, string>> = {
    '01': '?isol=' + edition,
    '02': '?aoi=' + aoiEdition,
    '03': '?mina=' + minaEdition,
    '04': '?ren=' + ren.edition,
    '05': '?kai=' + kai.edition,
    '06': '?sora=' + sora.edition,
    '07': '?yuzu=' + yuzu.edition,
  };
  const standard = new GLTFLoader();
  const field = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let personal: Promise<GLTF | null> = Promise.resolve(null);
  const load = async (slot: CastSlot | 'shoes') => {
    const key = slot === 'shoes' ? slot : slot.asset;
    const loader = key === '01' ? field : standard;
    const get = async (cache: RequestCache) => {
      const revision = revisions[key] ?? '';
      const response = await fetch('/assets/characters/' + key + '.glb' + revision, {
        cache,
        // All eight models share the same connection during the opening.
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error('Runner asset unavailable');
      const bytes = await response.arrayBuffer();
      const path = '/assets/characters/';
      const glb = await loader.parseAsync(bytes, path);
      if (slot !== 'shoes' && !matchesSlot(glb, slot)) {
        release(glb.scene);
        throw new Error('Runner does not match cast slot ' + slot.id);
      }
      // Same source bytes, independent armature, action mixer and shoe palette.
      if (slot !== 'shoes' && slot.id === 'player')
        personal = loader.parseAsync(bytes, path).catch(() => null);
      return glb;
    };
    // Retry only the damaged part. No late replacements during a race.
    const glb = await get('default').catch(() => get('reload'));
    // Count one decoded file, including after a retry. An unavailable file
    // and the optional duplicate skeleton for the PB never add a unit.
    onLoaded?.(++loaded, total);
    return glb;
  };
  const [library, runners] = await Promise.all([
    load('shoes').catch(() => null),
    Promise.allSettled(castModels.map(async (slot) => ({ slot, glb: await load(slot) }))),
  ]);
  const previous = await personal;
  if (!library) {
    if (previous) release(previous.scene);
    for (const runner of runners)
      if (runner.status === 'fulfilled') release(runner.value.glb.scene);
    return null;
  }
  const cast = new Map<string, Athlete>();
  const light = createFigureLight();
  for (const [index, runner] of runners.entries()) {
    if (runner.status !== 'fulfilled') {
      if (castModels[index]?.model === 'Yuzu')
        console.warn('Could not load 07 field model', runner.reason);
      if (castModels[index]?.model === 'Sora')
        console.warn('Could not load 06 field model', runner.reason);
      if (castModels[index]?.model === 'Kai')
        console.warn('Could not load 05 field model', runner.reason);
      if (castModels[index]?.model === 'Ren')
        console.warn('Could not load 04 field model', runner.reason);
      if (castModels[index]?.model === 'Mina')
        console.warn('Could not load 03 field model', runner.reason);
      if (castModels[index]?.model === 'Aoi')
        console.warn('Could not load 02 field model', runner.reason);
      if (castModels[index]?.id === playerSlot.id)
        console.warn('Could not load 01 field model', runner.reason);
      continue;
    }
    const { slot, glb } = runner.value;
    const athlete = dress(glb, library.scene, slot.model, light);
    if (athlete) cast.set(slot.id, athlete);
  }
  const personalBest = previous && dress(previous, library.scene, playerSlot.model);
  release(library.scene);
  return {
    personalBest,
    standIns: castModels
      .filter((slot) => slot !== playerSlot && !cast.has(slot.id))
      .map((slot) => slot.asset),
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
