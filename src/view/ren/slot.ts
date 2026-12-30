import * as THREE from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PaintKind } from '../rival/palette';

export const edition = '04.G6.1';
export const shoe = 'aero_carbon';
const source = '8c1c26043e265e83340d3d612f4cbb1c05211f049ea22cccc2640ef13519c437';
const assembly = '36dc6a090ecb642cacaadd1eb5463a6be435668e1257a37b27744458ecde1c5a';

export const paint = {
  Face: 'face',
  Features: 'detail',
  Trace: 'detail',
  Hair: 'hair',
  Hairline: 'detail',
  SnowComb: 'detail',
  Body: 'skin',
  BaseLayer: 'cloth',
  Knit: 'cloth',
  Insignia: 'detail',
  Shorts: 'cloth',
  Inner: 'sheer',
  Outer: 'sheer',
  Collar: 'sheer',
  Gloves: 'cloth',
  Socks: 'cloth',
  [shoe]: 'shoe',
} as const satisfies Record<string, PaintKind>;

export const takes = ['Passage', 'Drive', 'Race', 'CornerL', 'CornerR', 'Brake', 'Jog'] as const;

// F01 places the ball on flexible rubber. A heel-only or toe-only weight at
// that landmark would detach the ground probe from the visible shoe.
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

export function matchesRen({ scene, animations }: Pick<GLTF, 'scene' | 'animations'>) {
  const meta = scene.userData;
  if (
    meta.slot !== '04' ||
    meta.revision !== edition ||
    meta.source !== source ||
    meta.assembly !== assembly ||
    meta.action !== 'M02' ||
    meta.approvedTake !== 'Race' ||
    meta.shoe !== shoe ||
    meta.tread !== 'F01'
  )
    return false;
  const travel = scene.getObjectByName('Travel');
  if (
    !(travel instanceof THREE.Bone) ||
    travel.parent?.name !== 'Ren' ||
    scene.getObjectByName('Pelvis')?.parent !== travel
  )
    return false;
  const body = scene.getObjectByName('Body');
  if (!(body instanceof THREE.SkinnedMesh)) return false;
  const bones = body.skeleton.bones;
  if (bones.length !== 87 || bones[0] !== travel) return false;
  const labels = new Set(bones.map((b) => b.name));
  if (
    ![
      'Head',
      'Rib',
      'Belt',
      'HandL',
      'HandR',
      'ToeL',
      'ToeR',
      'ThreadL',
      'ThreadR',
      'Fan',
      ...Array.from({ length: 16 }, (_, i) => 'Fold' + String(i).padStart(2, '0')),
    ].every((n) => labels.has(n))
  )
    return false;
  const required = ['Pelvis.position', ...bones.slice(1).map((b) => b.name + '.quaternion')];
  for (const [name, kind] of Object.entries(paint)) {
    const part = scene.getObjectByName(name);
    if (!(part instanceof THREE.SkinnedMesh && part.material instanceof THREE.MeshStandardMaterial))
      return false;
    if (part.skeleton !== body.skeleton || (kind === 'sheer') !== part.material.transparent)
      return false;
    if (part.geometry.getAttribute('color')?.itemSize !== 4) return false;
    if (
      !['position', 'normal', 'uv', '_shade', 'skinWeight', 'skinIndex'].every((k) =>
        part.geometry.hasAttribute(k),
      )
    )
      return false;
    if (name === shoe && !hasTread(part)) return false;
    if (['Face', 'Features', 'Trace'].includes(name)) {
      if (!['Focus', 'Smile', 'Breath'].every((n, i) => part.morphTargetDictionary?.[n] === i))
        return false;
      required.push(name + '.morphTargetInfluences');
    }
  }
  return takes.every((name) => {
    const clip = THREE.AnimationClip.findByName(animations, name);
    if (!clip || !(clip.duration > 0)) return false;
    const tracks = new Map(clip.tracks.map((t) => [t.name, t]));
    if (!required.every((k) => tracks.has(k))) return false;
    if (name === 'Race' || name === 'Passage') {
      const [seconds, count] = name === 'Race' ? [27 / 60, 57] : [615 / 60, 1273];
      return (
        Math.abs(clip.duration - seconds) < 1e-6 &&
        tracks.get('Pelvis.position')?.times.length === count
      );
    }
    return true;
  });
}
