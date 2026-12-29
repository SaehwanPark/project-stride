import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PaintKind } from '../rival/palette';

export const edition = '02.G6.2';
const source = '44f6b31158ab75ed83ed31807d076685afaf5acee78eaac8f4dc82064768a39a';
export const shoe = 'aero_carbon';
export const paletteMap = {
  Face: 'face',
  Profile: 'detail',
  Body: 'skin',
  Training: 'cloth',
  Bob: 'hair',
  Lightning: 'hair',
  Scarlet: 'cloth',
  Edge: 'detail',
  Socks: 'cloth',
  [shoe]: 'shoe',
} as const satisfies Record<string, PaintKind>;

export const actions = ['Passage', 'Drive', 'Race', 'Brake', 'CornerL', 'CornerR'] as const;
export type Take = (typeof actions)[number];

// Only a retained rubber vertex can be a pressure landmark. At bind the
// two shoes share an identity mesh, +X is the athlete's left.
function validTread(mesh: THREE.SkinnedMesh) {
  if (mesh.userData.shoe !== shoe || mesh.userData.source !== 'F01') return false;
  const { position, uv, skinWeight, skinIndex } = mesh.geometry.attributes;
  if (!position || !uv || !skinWeight || !skinIndex) return false;
  const joints = mesh.skeleton.bones;
  const v = new THREE.Vector3();
  for (const side of ['L', 'R']) {
    const foot = joints.findIndex((b) => b.name === 'Foot' + side);
    const toe = joints.findIndex((b) => b.name === 'Toe' + side);
    if (foot < 0 || toe < 0) return false;
    const landmarks: THREE.Vector3[] = [];
    for (const station of ['Heel', 'Ball', 'Tip']) {
      for (const edge of ['Medial', 'Lateral']) {
        const xyz = mesh.userData[station + edge + side];
        if (!Array.isArray(xyz) || xyz.length !== 3 || !xyz.every(Number.isFinite)) return false;
        landmarks.push(new THREE.Vector3().fromArray(xyz));
      }
    }
    const found = new Set<number>();
    let flex = false;
    for (let i = 0; i < position.count; i++) {
      if (
        position.getX(i) > 0 !== (side === 'L') ||
        Math.abs(uv.getX(i) - 0.5) > 0.002 ||
        uv.getY(i) < 0.95
      )
        continue;
      let fore = 0,
        rear = 0;
      for (let j = 0; j < 4; j++) {
        const id = skinIndex.getComponent(i, j),
          w = skinWeight.getComponent(i, j);
        if (id === toe) fore += w;
        else if (id === foot) rear += w;
        else if (w !== 0) return false;
      }
      if (!(Math.abs(fore + rear - 1) < 0.0001) || fore < 0 || rear < 0) return false;
      if (fore > 0.05 && rear > 0.05) flex = true;
      v.fromBufferAttribute(position, i);
      const mark = landmarks.findIndex((p) => p.distanceToSquared(v) < 1e-11);
      if (mark < 0) continue;
      if ((mark < 2 ? rear : fore) < 0.99) return false;
      found.add(mark);
    }
    if (!flex || found.size !== landmarks.length) return false;
  }
  return true;
}

export function matchesAoi({ scene, animations }: Pick<GLTF, 'scene' | 'animations'>) {
  const meta = scene.userData;
  if (
    meta.slot !== '02' ||
    meta.source !== source ||
    meta.revision !== edition ||
    meta.shoe !== shoe
  )
    return false;
  for (const label of [
    'Pelvis',
    'Rib',
    'Head',
    'Neck',
    'Collar',
    'Tab',
    ...['L', 'R'].flatMap((side) =>
      ['Thigh', 'Shin', 'Foot', 'Toe', 'Upper', 'Hand', 'Cowl', 'Nape', 'Trail'].map(
        (b) => b + side,
      ),
    ),
  ]) {
    if (!(scene.getObjectByName(label) instanceof THREE.Bone)) return false;
  }
  for (const name of Object.keys(paletteMap)) {
    const ob = scene.getObjectByName(name);
    if (!(ob instanceof THREE.SkinnedMesh) || !(ob.material instanceof THREE.MeshStandardMaterial))
      return false;
    for (const attr of ['position', 'normal', 'color', 'uv', '_shade', 'skinWeight', 'skinIndex'])
      if (!ob.geometry.hasAttribute(attr)) return false;
    if (name === shoe && !validTread(ob)) return false;
    if (
      (name === 'Face' || name === 'Profile') &&
      !['Resolve', 'Challenge', 'Call'].every((k, i) => ob.morphTargetDictionary?.[k] === i)
    )
      return false;
  }
  return actions.every((name) =>
    animations.some(
      (clip) =>
        clip.name === name &&
        clip.duration > 0 &&
        [
          'Pelvis.position',
          'FootL.quaternion',
          'ToeR.quaternion',
          'Face.morphTargetInfluences',
          'Profile.morphTargetInfluences',
        ].every((key) => clip.tracks.some((t) => t.name === key)),
    ),
  );
}
