import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { dressIsol } from './isol/runner';
import { accepts, fieldAthlete } from './rival/field';
import { aki } from './aki/slot';
import { strideAki } from './aki/stride';
import { yuzu } from './yuzu/slot';
import { strideYuzu } from './yuzu/stride';
import { sora } from './sora/slot';
import { strideSora } from './sora/stride';
import { edition as kaiEdition, matchesKai } from './kai/slot';
import { dressKai } from './kai/runner';
import { dressRen } from './ren/runner';
import { edition as renEdition, matchesRen } from './ren/slot';
import { dressMina } from './mina/runner';
import { edition as minaEdition, matchesMina } from './mina/slot';
import { dressAoi } from './aoi/runner';
import { edition as aoiEdition, matchesAoi } from './aoi/slot';
import { edition, isField } from './isol/slot';
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { castModels, playerSlot, type CastSlot, type AthleteFrame } from './athlete-cue';
import type { createProbe } from './athlete-probe';
import { createFigureLight, type FigureLight } from './figure-light';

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

const fieldFiles = {
  Sora: { file: sora, animate: strideSora },
  Yuzu: { file: yuzu, animate: strideYuzu },
  Aki: { file: aki, animate: strideAki },
};

const dress = (glb: GLTF, slot: CastSlot, light?: FigureLight): Athlete | null => {
  const dispose = () => release(glb.scene);
  const { model } = slot;
  try {
    if (model === 'Iseol') return dressIsol(glb, dispose, light);
    if (model === 'Aoi') return dressAoi(glb, dispose, light);
    if (model === 'Ren') return dressRen(glb, dispose, light);
    if (model === 'Kai') return dressKai(glb, dispose, light);
    if (model === 'Mina') return dressMina(glb, dispose, light);
    const { file, animate } = fieldFiles[model];
    return fieldAthlete(file, glb, animate, dispose, light);
  } catch (reason) {
    console.warn('Could not bind the ' + slot.asset + ' field model', reason);
    dispose();
    return null;
  }
};

// Reject an outdated cached skeleton before binding the rig or cloning the PB.
const matchesSlot = (glb: GLTF, { model }: CastSlot) => {
  if (model === 'Ren') return matchesRen(glb);
  if (model === 'Kai') return matchesKai(glb);
  if (glb.scene.getObjectByName('Pelvis')?.parent?.name !== model) return false;
  if (model === 'Iseol') return isField(glb);
  if (model === 'Mina') return matchesMina(glb);
  if (model === 'Aoi') return matchesAoi(glb);
  return accepts(fieldFiles[model].file, glb);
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
): Promise<Cast> => {
  let loaded = 0;
  // All eight runners now carry their own shoes in the same GLB.
  const total = castModels.length;
  onLoaded?.(loaded, total);
  const revisions: Readonly<Record<CastSlot['asset'], string>> = {
    '01': '?isol=' + edition,
    '02': '?aoi=' + aoiEdition,
    '03': '?mina=' + minaEdition,
    '04': '?ren=' + renEdition,
    '05': '?kai=' + kaiEdition,
    '06': '?sora=' + sora.edition,
    '07': '?yuzu=' + yuzu.edition,
    '08': '?aki=' + aki.edition,
  };
  const standard = new GLTFLoader();
  const field = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let personal: Promise<GLTF | null> = Promise.resolve(null);
  const load = async (slot: CastSlot) => {
    const key = slot.asset;
    const loader = key === '01' ? field : standard;
    const get = async (cache: RequestCache) => {
      const revision = revisions[key];
      const response = await fetch('/assets/characters/' + key + '.glb' + revision, {
        cache,
        // All eight models share the same connection during the opening.
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error('Runner asset unavailable');
      const bytes = await response.arrayBuffer();
      const path = '/assets/characters/';
      const glb = await loader.parseAsync(bytes, path);
      if (!matchesSlot(glb, slot)) {
        release(glb.scene);
        throw new Error('Runner does not match cast slot ' + slot.id);
      }
      // Same source bytes, independent armature, action mixer and shoe palette.
      if (slot.id === 'player') personal = loader.parseAsync(bytes, path).catch(() => null);
      return glb;
    };
    // Retry only the damaged part. No late replacements during a race.
    const glb = await get('default').catch(() => get('reload'));
    // Count one decoded file, including after a retry. An unavailable file
    // and the optional duplicate skeleton for the PB never add a unit.
    onLoaded?.(++loaded, total);
    return glb;
  };
  const runners = await Promise.allSettled(
    castModels.map(async (slot) => ({ slot, glb: await load(slot) })),
  );
  const previous = await personal;
  const cast = new Map<string, Athlete>();
  const light = createFigureLight();
  for (const [index, runner] of runners.entries()) {
    if (runner.status !== 'fulfilled') {
      console.warn('Could not load ' + castModels[index]?.asset + ' field model', runner.reason);
      continue;
    }
    const { slot, glb } = runner.value;
    const athlete = dress(glb, slot, light);
    if (athlete) cast.set(slot.id, athlete);
  }
  const personalBest = previous && dress(previous, playerSlot);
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
