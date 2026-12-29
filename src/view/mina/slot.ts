import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PaintKind } from '../rival/palette';

export const edition = '03.120.1';
export const shoe = 'tempo_hybrid';
const source = 'a92a0690ce3e6010dbab390426077a4354e80ce63c9ed349cc16bd3075118adf';
export const paint = {
  Arms: 'skin',
  ChiffonL: 'sheer',
  ChiffonR: 'sheer',
  Coral: 'hair',
  Crown: 'hair',
  Gaze: 'detail',
  Hands: 'skin',
  Legs: 'skin',
  Mouth: 'detail',
  Nose: 'detail',
  Oval: 'face',
  Piping: 'cloth',
  Ponytail: 'hair',
  Shorts: 'cloth',
  Sleeve: 'cloth',
  Socks: 'cloth',
  Tank: 'cloth',
  Timepiece: 'detail',
  [shoe]: 'shoe',
} as const satisfies Record<string, PaintKind>;

export const takes = [
  'Idle',
  'Watch',
  'First',
  'Jog',
  'Cruise',
  'Balance',
  'Surge',
  'Spend',
  'Brake',
  'Release',
  'ArcL',
  'ArcR',
  'Crest',
] as const;

export function matchesMina({ scene, animations }: Pick<GLTF, 'scene' | 'animations'>) {
  const meta = scene.userData;
  if (meta.slot !== '03' || meta.source !== source || meta.revision !== edition) return false;
  for (const name of ['Head', 'HandL', 'ToeR', 'WispFanarc2', 'Veil43L', 'Veil43R']) {
    if (!(scene.getObjectByName(name) instanceof THREE.Bone)) return false;
  }
  for (const [key, kind] of Object.entries(paint)) {
    const part = scene.getObjectByName(key);
    if (!(part instanceof THREE.SkinnedMesh && part.material instanceof THREE.MeshStandardMaterial))
      return false;
    if (part.material.transparent !== (kind === 'sheer')) return false;
    if (part.geometry.getAttribute('color')?.itemSize !== 4) return false;
    for (const attribute of ['position', 'normal', '_shade', 'uv', 'skinIndex', 'skinWeight']) {
      if (!part.geometry.hasAttribute(attribute)) return false;
    }
  }
  return [...takes, 'Acting'].every((name) =>
    animations.some(
      (clip) =>
        clip.name === name &&
        clip.duration > 0 &&
        clip.tracks.some(
          (track) =>
            track.name === (name === 'Acting' ? 'Gaze.morphTargetInfluences' : 'Pelvis.position'),
        ),
    ),
  );
}
