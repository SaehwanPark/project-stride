import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { shoeModels } from '../shoes';

export const edition = '01.100.1';
const source = 'd319ed50f20e0887801f3d494a37ac4632ada5ecab8452d48758d012b1e5a916';

export const takes = [
  'Ready',
  'Start',
  'Piston',
  'Drive',
  'Sprint',
  'Straight',
  'Race',
  'Coast',
  'Cheer',
  'Expressions',
  'CornerL',
  'CornerR',
  'Tuck',
  'Release',
  'Last',
  'Tired',
  'Brake',
  'PassR',
  'PassL',
] as const;
export type Take = (typeof takes)[number];

const panels = ['Profile', 'Athlete', 'Indigo', 'Gold', 'Jacket', 'Number', 'Insignia', 'Wrap'];
const mouth = [
  'Smile',
  'Open',
  'Wink',
  'Breath',
  'Delight',
  'Focus',
  'Surprise',
  'Uneasy',
  'OpenHalf',
  'WinkHalf',
  'BreathHalf',
];
const targets = {
  Portrait: mouth,
  Expression: mouth,
  Gaze: [
    ...mouth.map((key) => 'Lid' + key),
    'Blink',
    'BlinkHalf',
    'GlanceL',
    'GlanceR',
    'Down',
    'Horizon',
  ],
  Stride: ['FlexL', 'FlexR'],
  Shoulders: ['LiftL', 'LiftR'],
  Indigo: ['Streamline'],
};

export const joint = (root: THREE.Group, name: string) => {
  const part = root.getObjectByName(name);
  if (!(part instanceof THREE.Bone)) throw new Error('Missing Iseol joint ' + name);
  return part;
};

export const panel = (root: THREE.Group, name: string) => {
  const part = root.getObjectByName(name);
  if (!(part instanceof THREE.SkinnedMesh)) throw new Error('Missing Iseol surface ' + name);
  return part;
};

// Check the resource as well as the cache key. The retired 01 also had a
// Pelvis, a Head and three stride loops, but none of these bind frames.
export function isField({ scene: root, animations }: Pick<GLTF, 'scene' | 'animations'>) {
  const meta = root.userData;
  if (
    meta.slot !== '01' ||
    meta.revision !== edition ||
    meta.source !== source ||
    root.getObjectByName('Pelvis')?.parent?.name !== 'Iseol'
  )
    return false;
  const bones = [
    'Head',
    'Rib',
    'TailKnot',
    'Hood',
    'Lock01_01',
    'Fold01',
    'Edge32',
    'Pouch',
    'Feather',
  ];
  for (const side of ['L', 'R']) {
    for (const base of ['Collar', 'Upper', 'Radius', 'Thumb2', 'Foot', 'Toe', 'Silk', 'Wing']) {
      bones.push(base + side + (base === 'Silk' ? '_01' : ''));
    }
  }
  if (!bones.every((name) => root.getObjectByName(name) instanceof THREE.Bone)) return false;
  for (const name of new Set([...panels, ...Object.keys(targets), ...shoeModels])) {
    const obj = root.getObjectByName(name);
    if (
      !(obj instanceof THREE.SkinnedMesh) ||
      !(obj.material instanceof THREE.MeshStandardMaterial) ||
      !['position', 'normal', 'color', 'uv', 'skinIndex', 'skinWeight'].every((k) =>
        obj.geometry.hasAttribute(k),
      )
    )
      return false;
  }
  for (const [name, keys] of Object.entries(targets)) {
    const dict = panel(root, name).morphTargetDictionary;
    if (!dict || !keys.every((k) => dict[k] !== undefined)) return false;
  }
  for (const name of shoeModels) {
    const { userData } = panel(root, name);
    for (const side of ['L', 'R']) {
      for (const label of [
        'BallMedial',
        'BallLateral',
        'TipMedial',
        'TipLateral',
        'HeelMedial',
        'HeelLateral',
      ]) {
        const coords: unknown = userData[label + side];
        if (!Array.isArray(coords) || coords.length !== 3 || !coords.every(Number.isFinite))
          return false;
      }
    }
  }
  return takes.every((name) =>
    animations.some(
      (clip) =>
        clip.name === name &&
        clip.duration > 0 &&
        clip.tracks.some(
          (track) =>
            track.name ===
            (name === 'Expressions' ? 'Gaze.morphTargetInfluences' : 'Pelvis.position'),
        ),
    ),
  );
}
