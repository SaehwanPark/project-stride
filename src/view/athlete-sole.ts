import { DECK_LIFT } from '@sim/tread';
import { floorContact, type GroundIndex } from '@sim/ground';
import * as THREE from 'three';

interface RubberBind {
  readonly foot: { readonly at: THREE.Vector3 };
  readonly toe: { readonly at: THREE.Vector3 };
}

interface Patch {
  readonly heel: THREE.Vector3;
  readonly toe: THREE.Vector3;
}

// The tread region is skinned to Foot and Toe. Split the weighted
// positions once, so ankle pitch and forefoot flex can vary independently.
const readRubber = (mesh: THREE.SkinnedMesh, leg: RubberBind, side: 'L' | 'R') => {
  const { position, uv, skinIndex, skinWeight } = mesh.geometry.attributes;
  if (!position || !uv || !skinIndex || !skinWeight) throw new Error('Missing rubber surface');
  const tipId = mesh.skeleton.bones.findIndex((b) => b.name === 'Toe' + side);
  if (tipId < 0) throw new Error('Missing toe');
  const v = new THREE.Vector3(),
    center = v.clone(),
    temp = v.clone();
  const tags = ['BallMedial', 'BallLateral', 'TipMedial', 'TipLateral'].map((n) =>
    new THREE.Vector3().fromArray(mesh.userData[n + side]),
  );
  const sample = (i: number): Patch => {
    let weight = 0;
    for (let j = 0; j < 4; j++) {
      if (skinIndex.getComponent(i, j) === tipId) weight = skinWeight.getComponent(i, j);
    }
    const toe = v.clone().sub(leg.toe.at).multiplyScalar(weight);
    return { toe, heel: v.clone().sub(leg.foot.at).sub(toe) };
  };
  const pads = new Map<number, Patch>();
  const shell: Patch[] = [];
  const indices = new Map<number, number>();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    if (v.x > 0 !== (side === 'L') || Math.abs(uv.getX(i) - 0.5) > 0.002 || uv.getY(i) < 0.95)
      continue;
    // A higher vertex can reach a vertical stair face first.
    shell.push(sample(i));
    const mark = tags.findIndex((p) => p.distanceToSquared(v) < 1e-11);
    if (mark >= 0) pads.set(mark, sample(i));
    // UV seams duplicate rubber vertices. Keep the lowest point in each ~2 mm cell.
    const cell = Math.round(v.x * 450) * 256 + Math.round(v.z * 450);
    const prev = indices.get(cell);
    if (prev === undefined || position.getY(prev) > v.y) indices.set(cell, i);
  }
  const medial = pads.get(0),
    lateral = pads.get(1);
  const inner = pads.get(2),
    outer = pads.get(3);
  if (!medial || !lateral || !inner || !outer) throw new Error('Missing ball pad');
  const sole: Patch[] = [];
  for (const id of indices.values()) {
    v.fromBufferAttribute(position, id);
    sole.push(sample(id));
  }
  const posed = (point: Patch, angle: THREE.Quaternion, flex: THREE.Quaternion) =>
    v.copy(point.toe).applyQuaternion(flex).add(point.heel).applyQuaternion(angle);
  const span = tags[2]!.clone().add(tags[3]!).sub(tags[0]!).sub(tags[1]!).multiplyScalar(0.5);
  return {
    span,
    pivot: (angle: THREE.Quaternion, flex: THREE.Quaternion) =>
      center.copy(posed(medial, angle, flex)).lerp(posed(lateral, angle, flex), 0.5),
    end: (angle: THREE.Quaternion, flex: THREE.Quaternion) =>
      center.copy(posed(inner, angle, flex)).lerp(posed(outer, angle, flex), 0.5),
    clearance(
      floor: GroundIndex,
      ankle: THREE.Vector3,
      angle: THREE.Quaternion,
      flex: THREE.Quaternion,
      level: number,
      stairs: boolean,
    ) {
      let lowest = Infinity;
      for (const point of stairs ? shell : sole) {
        posed(point, angle, flex).add(ankle);
        temp.set(v.x, level, v.z);
        // The height hint normally separates overpasses. A steep riser
        // can put the neighbouring tread just outside the 18 cm band.
        const surface =
          floorContact(floor, temp) ??
          floorContact(floor, temp.setY(level + 0.22)) ??
          floorContact(floor, temp.setY(level - 0.22));
        if (surface) lowest = Math.min(lowest, v.y - surface.height - DECK_LIFT);
      }
      return lowest;
    },
  };
};
export type Sole = ReturnType<typeof readRubber>;

export const rubberRack = (
  shoes: ReadonlyMap<string, THREE.SkinnedMesh>,
  leg: RubberBind,
  side: 'L' | 'R',
) => {
  const table = new Map<string, Sole>();
  for (const [id, mesh] of shoes) table.set(id, readRubber(mesh, leg, side));
  return (id: string) => {
    const sole = table.get(id);
    if (!sole) throw new Error('Unfitted shoe');
    return sole;
  };
};
