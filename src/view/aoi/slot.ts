import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PaintKind } from '../rival/palette';

export const edition = '02.111.1';
const source = '4c48bcb5497337e0430594701bcd0fa32610f15cc5476d715dc1f650df21cc24';
export const shoe = 'aero_carbon';
export const paletteMap = {
  Face: 'face',
  Profile: 'detail',
  Gaze: 'detail',
  Mouth: 'detail',
  Bob: 'hair',
  Lightning: 'hair',
  Shoulders: 'skin',
  Hands: 'skin',
  Quads: 'skin',
  CoreSuit: 'cloth',
  Bands: 'cloth',
  Shorts: 'cloth',
  Racerback: 'cloth',
  Socks: 'cloth',
  [shoe]: 'shoe',
} as const satisfies Record<string, PaintKind>;

export const actions = [
  'Set',
  'Break',
  'Short',
  'Tempo',
  'Pitch',
  'Kick',
  'Winded',
  'Brake',
  'InsideL',
  'InsideR',
  'Recover',
] as const;
export type Take = (typeof actions)[number];

export function matchesAoi({ scene, animations }: Pick<GLTF, 'scene' | 'animations'>) {
  const meta = scene.userData;
  if (meta.slot !== '02' || meta.source !== source || meta.revision !== edition) return false;
  for (const label of [
    'Pelvis',
    'Head',
    'Rib',
    'Bob00A',
    'Bob52B',
    'HandL',
    'Foot2R',
    'ToeL',
    'FoldR',
  ]) {
    if (!(scene.getObjectByName(label) instanceof THREE.Bone)) return false;
  }
  for (const name of Object.keys(paletteMap)) {
    const ob = scene.getObjectByName(name);
    if (!(ob instanceof THREE.SkinnedMesh) || !(ob.material instanceof THREE.MeshStandardMaterial))
      return false;
    for (const attrib of [
      'position',
      'normal',
      'color',
      'uv',
      '_shade',
      'skinWeight',
      'skinIndex',
    ]) {
      if (!ob.geometry.hasAttribute(attrib)) return false;
    }
  }
  return [...actions, 'Scan'].every((name) =>
    animations.some(
      (clip) =>
        clip.name === name &&
        clip.duration > 0 &&
        clip.tracks.some(
          (t) => t.name === (name === 'Scan' ? 'Gaze.morphTargetInfluences' : 'Pelvis.position'),
        ),
    ),
  );
}
