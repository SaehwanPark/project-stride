import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AthleteFrame } from '../athlete-cue';
import { createProbe } from '../athlete-probe';
import { FIGURE_LAYER, type FigureLight } from '../figure-light';
import { WATER_LAYER } from '../water-reflection';
import { panel } from './bind';
import { ground } from './ground';
import { palette, type PaintKind } from './palette';

export interface FieldFile {
  readonly edition: string;
  readonly source: string;
  readonly shoe: string;
  readonly crown: number;
  readonly paint: Readonly<Record<string, PaintKind>>;
  readonly bones: readonly string[];
  readonly takes: readonly string[];
  readonly eyes: string;
}

export function accepts(
  file: FieldFile,
  { scene, animations }: Pick<GLTF, 'scene' | 'animations'>,
) {
  const meta = scene.userData;
  if (
    meta.slot !== file.edition.slice(0, 2) ||
    meta.source !== file.source ||
    meta.revision !== file.edition
  )
    return false;
  for (const name of file.bones) {
    if (!(scene.getObjectByName(name) instanceof THREE.Bone)) return false;
  }
  for (const [name, kind] of Object.entries(file.paint)) {
    const part = scene.getObjectByName(name);
    if (!(part instanceof THREE.SkinnedMesh && part.material instanceof THREE.MeshStandardMaterial))
      return false;
    if ((kind === 'sheer') !== part.material.transparent) return false;
    if (part.geometry.getAttribute('color')?.itemSize !== 4) return false;
    for (const channel of ['uv', '_shade', 'skinWeight', 'skinIndex', 'position', 'normal']) {
      if (!part.geometry.hasAttribute(channel)) return false;
    }
  }
  for (const name of [...file.takes, 'Acting']) {
    const target = name === 'Acting' ? file.eyes + '.morphTargetInfluences' : 'Pelvis.position';
    const clip = THREE.AnimationClip.findByName(animations, name);
    if (!clip || clip.duration <= 0 || !clip.tracks.some((t) => t.name === target)) return false;
  }
  return true;
}

interface Performance {
  sample(frame: AthleteFrame): Readonly<Record<string, number>> & { readonly running: number };
  release(): void;
}

export function fieldAthlete(
  file: FieldFile,
  glb: GLTF,
  animate: (glb: GLTF) => Performance,
  dispose: () => void,
  light?: FigureLight,
) {
  const root = glb.scene;
  root.updateMatrixWorld(true);
  root.traverse((o) => o.layers.enable(WATER_LAYER));
  const obsolete = new Set<THREE.Material>();
  for (const [name, kind] of Object.entries(file.paint)) {
    const mesh = panel(root, name);
    obsolete.add(mesh.material as THREE.MeshStandardMaterial);
    if (light && kind !== 'detail' && kind !== 'sheer') mesh.layers.enable(FIGURE_LAYER);
    mesh.castShadow = kind !== 'sheer';
    mesh.frustumCulled = false;
    mesh.material = palette(name, kind, light);
  }
  obsolete.forEach((material) => material.dispose());
  const rack = new Map([[file.shoe, panel(root, file.shoe)]]);
  const support = ground(root, rack);
  const probe = createProbe(root, rack, file.crown);
  const play = animate(glb);
  let last: ReturnType<Performance['sample']> | undefined;
  return {
    root,
    probe: {
      ...probe,
      read: () => ({
        ...probe.read(),
        rivalModel: { edition: file.edition, shoe: file.shoe, ...last },
      }),
    },
    pose(frame: AthleteFrame) {
      last = play.sample(frame);
      support(frame);
      probe.update(frame, last.running);
    },
    dispose() {
      play.release();
      dispose();
    },
  };
}
