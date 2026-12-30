import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PaintKind } from '../rival/palette';

export const edition = '03.G6.1';
export const shoe = 'tempo_hybrid';
const source = 'c12e277b1becb4bf9e1cf40745bcb3bf39d3f6a3c66395f07a5acc31dd6d7355';
export const paint = {
  Face: 'face',
  Profile: 'detail',
  Trace: 'detail',
  Hair: 'hair',
  Hairline: 'detail',
  ShellPin: 'hair',
  Body: 'skin',
  Silhouette: 'detail',
  Jacket: 'cloth',
  Sail: 'sheer',
  Watch: 'detail',
  Socks: 'cloth',
  [shoe]: 'shoe',
} as const satisfies Record<string, PaintKind>;

export const takes = ['Passage', 'Drive', 'Race', 'CornerL', 'CornerR', 'Brake'] as const;
const face = ['Smile', 'Resolve', 'Joy'];
const correction = ['Sleeve.L', 'Sleeve.R'];

// Use the same bind-position lookup as the contact probe. F01 has separate
// heel, ball and tip patches on both sides of a deforming tread.
function hasPads(mesh: THREE.SkinnedMesh) {
  const { position, uv, skinIndex, skinWeight } = mesh.geometry.attributes;
  if (!position || !uv || !skinIndex || !skinWeight) return false;
  const v = new THREE.Vector3(),
    bind = new THREE.Vector3();
  const used = new Set<number>();
  for (const side of ['L', 'R']) {
    for (const region of ['Heel', 'Ball', 'Tip']) {
      const joint = (region === 'Heel' ? 'Foot' : 'Toe') + side;
      for (const edge of ['Medial', 'Lateral']) {
        const xyz = mesh.userData[region + edge + side];
        if (!Array.isArray(xyz) || xyz.length !== 3 || !xyz.every(Number.isFinite)) return false;
        bind.fromArray(xyz);
        if (bind.x > 0 !== (side === 'L')) return false;
        let i = 0;
        while (
          i < position.count &&
          v.fromBufferAttribute(position, i).distanceToSquared(bind) >= 1e-11
        )
          i++;
        if (i === position.count || uv.getX(i) !== 0.5 || uv.getY(i) !== 1) return false;
        let w = 0;
        for (let j = 0; j < 4; j++) {
          const b = mesh.skeleton.bones[skinIndex.getComponent(i, j)];
          if (b?.name === joint) w += skinWeight.getComponent(i, j);
        }
        if (!(w > 0.9999)) return false;
        used.add(i);
      }
    }
  }
  return used.size === 12 && mesh.userData.shoe === shoe && mesh.userData.source === 'F01';
}

export function matchesMina({ scene, animations }: Pick<GLTF, 'scene' | 'animations'>) {
  const meta = scene.userData;
  if (
    meta.slot !== '03' ||
    meta.source !== source ||
    meta.revision !== edition ||
    meta.shoe !== shoe ||
    meta.action !== 'M02' ||
    meta.approvedTake !== 'Race'
  )
    return false;
  for (const name of [
    'Pelvis',
    'Rib',
    'Neck',
    'Head',
    'Braid3R',
    'Sail2R',
    ...['L', 'R'].flatMap((side) =>
      ['Hand', 'Puff', 'Thigh', 'Shin', 'Foot', 'Toe'].map((k) => k + side),
    ),
  ]) {
    if (!(scene.getObjectByName(name) instanceof THREE.Bone)) return false;
  }
  const required = [
    'Pelvis.position',
    'FootL.quaternion',
    'FootR.quaternion',
    'ToeL.quaternion',
    'ToeR.quaternion',
    'PuffL.quaternion',
    'PuffR.quaternion',
    'Braid3R.quaternion',
    'Sail2R.quaternion',
  ];
  for (const [key, kind] of Object.entries(paint)) {
    const part = scene.getObjectByName(key);
    if (!(part instanceof THREE.SkinnedMesh && part.material instanceof THREE.MeshStandardMaterial))
      return false;
    if (part.material.transparent !== (kind === 'sheer')) return false;
    if (part.geometry.getAttribute('color')?.itemSize !== 4) return false;
    for (const attribute of ['position', 'normal', '_shade', 'uv', 'skinIndex', 'skinWeight']) {
      if (!part.geometry.hasAttribute(attribute)) return false;
    }
    if (key === shoe && !hasPads(part)) return false;
    const keys = ['Face', 'Profile', 'Trace'].includes(key)
      ? face
      : ['Body', 'Silhouette'].includes(key)
        ? correction
        : undefined;
    if (keys) {
      if (!keys.every((k, i) => part.morphTargetDictionary?.[k] === i)) return false;
      required.push(key + '.morphTargetInfluences');
    }
  }
  return takes.every((name) => {
    const clip = THREE.AnimationClip.findByName(animations, name);
    if (!clip || !(clip.duration > 0)) return false;
    const tracks = new Map(clip.tracks.map((t) => [t.name, t]));
    return (
      required.every((k) => tracks.has(k)) &&
      (name !== 'Race' ||
        (Math.abs(clip.duration - 26 / 60) < 1e-6 &&
          tracks.get('Pelvis.position')?.times.length === 55))
    );
  });
}
