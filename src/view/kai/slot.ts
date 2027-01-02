import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PaintKind } from '../rival/palette';

export const edition = '05.G6.1';
export const shoe = 'trail_spike';
const source = 'a8962c35d2a9315d75e7cb241d493332b428dca790a29f72e052ee6b1ac9f5f5';
const assembly = '4adf46b883c3c8bb56ee0c0bbf77967fe933ea35df2a2e8415efd9fd871516f1';

export const paint = {
  Hair: 'hair',
  HairBand: 'cloth',
  HairInk: 'detail',
  FaceInk: 'detail',
  Features: 'detail',
  Face: 'face',
  Body: 'skin',
  Costume: 'cloth',
  Costume_Flare_pattern: 'cloth',
  Jacket: 'cloth',
  Jacket_Beacon_pattern: 'cloth',
  Jacket_Inside_pattern: 'cloth',
  Jacket_Rays_pattern: 'cloth',
  Shorts_Horizon_pattern: 'cloth',
  Shorts: 'cloth',
  Shorts_Rear_pattern: 'cloth',
  Compression_Inner_pattern: 'cloth',
  Compression: 'cloth',
  Costume_Bib_pattern: 'cloth',
  Costume_Back_pattern: 'cloth',
  Gear: 'cloth',
  Gear_Outside_pattern: 'cloth',
  Gear_Inside_pattern_001: 'cloth',
  trail_spike: 'shoe',
  Gear_Knit_R_pattern: 'cloth',
  Gear_Knit_L_pattern: 'cloth',
} as const satisfies Record<string, PaintKind>;
export const printed = new Set<string>([
  'Costume_Flare_pattern',
  'Jacket_Beacon_pattern',
  'Jacket_Inside_pattern',
  'Jacket_Rays_pattern',
  'Shorts_Horizon_pattern',
  'Shorts_Rear_pattern',
  'Compression_Inner_pattern',
  'Costume_Bib_pattern',
  'Costume_Back_pattern',
  'Gear_Outside_pattern',
  'Gear_Inside_pattern_001',
  'Gear_Knit_R_pattern',
  'Gear_Knit_L_pattern',
]);
export const takes = ['Passage', 'Drive', 'Race', 'CornerL', 'CornerR', 'Brake', 'Jog'] as const;
function hasTread(mesh: THREE.SkinnedMesh) {
  if (mesh.userData.source !== 'F01' || mesh.userData.shoe !== shoe) return false;
  const { position, uv, skinIndex, skinWeight } = mesh.geometry.attributes;
  if (!position || !uv || !skinIndex || !skinWeight) return false;
  const point = new THREE.Vector3(),
    target = point.clone();
  const found = new Set<number>();
  for (const side of ['L', 'R']) {
    for (const station of ['Heel', 'Ball', 'Tip']) {
      for (const edge of ['Medial', 'Lateral']) {
        const xyz = mesh.userData[station + edge + side];
        if (!Array.isArray(xyz) || xyz.length !== 3 || !xyz.every(Number.isFinite)) return false;
        target.fromArray(xyz);
        if (target.x > 0 !== (side === 'L')) return false;
        let i = 0;
        while (
          i < position.count &&
          point.fromBufferAttribute(position, i).distanceToSquared(target) >= 1e-11
        )
          i++;
        if (i === position.count || uv.getX(i) !== 0.5 || uv.getY(i) !== 1) return false;
        let toe = 0,
          heel = 0;
        for (let j = 0; j < 4; j++) {
          const joint = mesh.skeleton.bones[skinIndex.getComponent(i, j)]?.name;
          const w = skinWeight.getComponent(i, j);
          if (joint === 'Toe' + side) toe += w;
          if (joint === 'Foot' + side) heel += w;
        }
        if (Math.abs(toe + heel - 1) > 1e-5) return false;
        if (
          station === 'Ball'
            ? !(toe > 0 && heel > 0)
            : station === 'Tip'
              ? toe < 0.9999
              : heel < 0.9999
        )
          return false;
        found.add(i);
      }
    }
  }
  return found.size === 12;
}

export function matchesKai({ scene, animations }: Pick<GLTF, 'scene' | 'animations'>) {
  const meta = scene.userData;
  if (
    meta.slot !== '05' ||
    meta.revision !== edition ||
    meta.source !== source ||
    meta.assembly !== assembly ||
    meta.action !== 'M01' ||
    meta.approvedTake !== 'Race' ||
    meta.shoe !== shoe ||
    meta.tread !== 'F01'
  )
    return false;
  const travel = scene.getObjectByName('Travel');
  const body = scene.getObjectByName('Body');
  if (
    !(travel instanceof THREE.Bone) ||
    travel.parent?.name !== 'Kai' ||
    scene.getObjectByName('Pelvis')?.parent !== travel ||
    !(body instanceof THREE.SkinnedMesh)
  )
    return false;
  const bones = body.skeleton.bones;
  if (bones.length !== 87 || bones[0] !== travel) return false;
  const required = [
    'Pelvis.position',
    'CuffL.position',
    'CuffR.position',
    ...bones.slice(1).map((b) => b.name + '.quaternion'),
  ];
  for (const name of Object.keys(paint)) {
    const mesh = scene.getObjectByName(name);
    if (
      !(mesh instanceof THREE.SkinnedMesh && mesh.material instanceof THREE.MeshStandardMaterial) ||
      mesh.skeleton !== body.skeleton ||
      mesh.geometry.getAttribute('color')?.itemSize !== 4 ||
      Boolean(mesh.material.map) !== printed.has(name) ||
      !['position', 'normal', 'uv', '_shade', 'skinWeight', 'skinIndex'].every((k) =>
        mesh.geometry.hasAttribute(k),
      )
    )
      return false;
    if (name === shoe && !hasTread(mesh)) return false;
    if (mesh.morphTargetInfluences?.length) required.push(name + '.morphTargetInfluences');
  }
  for (const name of ['Face', 'Features', 'FaceInk']) {
    const mesh = scene.getObjectByName(name);
    if (
      !(mesh instanceof THREE.SkinnedMesh) ||
      !['Smile', 'Rush', 'Focus', 'Breath', 'Blink'].every(
        (key, i) => mesh.morphTargetDictionary?.[key] === i,
      )
    )
      return false;
  }
  return takes.every((name) => {
    const clip = THREE.AnimationClip.findByName(animations, name);
    if (!clip || clip.duration <= 0) return false;
    const names = new Set(clip.tracks.map((t) => t.name));
    if (!required.every((n) => names.has(n))) return false;
    return name !== 'Race' || Math.abs(clip.duration - 25.666666 / 60) < 1e-6;
  });
}
