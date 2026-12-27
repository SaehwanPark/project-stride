import * as THREE from 'three';
import { createViewRng } from '../toon-utils';

type Place = {
  readonly base: THREE.Matrix4;
  readonly pulse: number;
  readonly phase: number;
  readonly position: number;
  readonly side: number;
  readonly energy: number;
  readonly color: THREE.Color;
};
type Supporter = THREE.Mesh & { morphTargetInfluences: number[] };
type Animation = (time: number, excitement: number, focus: number) => void;

function salute(spot: Place, clock: number, surge: number) {
  const call = 0.5 + 0.5 * Math.cos(spot.pulse * clock + spot.phase);
  const pause = 0.5 + 0.5 * Math.sin(clock * 2.732 + spot.phase - spot.position * 0.217);
  return spot.energy * (0.128 + 0.179 * surge + 0.23 * pause + (0.23 + 0.46 * surge) * call);
}

function block(
  stand: THREE.Group,
  model: Supporter,
  places: Place[],
  fabric: THREE.Material,
): Animation {
  const row = new THREE.InstancedMesh(model.geometry, fabric, places.length);
  row.name = 'Supporters ' + model.name;
  stand.add(row);
  places.forEach((p, i) => {
    row.setMatrixAt(i, p.base);
    row.setColorAt(i, p.color);
  });
  row.computeBoundingSphere();
  const weights = model.morphTargetInfluences;
  return (time, surge, focus) => {
    for (const [i, p] of places.entries()) {
      const v = THREE.MathUtils.clamp(salute(p, time, surge), 0, 1) * 4;
      const a = Math.floor(v);
      // Adjacent sculpted poses share the grips, elbows and foot positions.
      weights.fill(0);
      // Two additive gaze shapes precede the four support poses in the Blender library.
      const gaze = p.side * Math.tanh((p.position - focus) / 11);
      weights[gaze >= 0 ? 0 : 1] = Math.abs(gaze) * p.energy;
      if (a > 0) weights[a + 1] = 1 - (v - a);
      if (a < 4) weights[a + 2] = v - a;
      row.setMorphAt(i, model);
    }
    if (row.morphTexture) row.morphTexture.needsUpdate = true;
  };
}

function posed(model: THREE.Object3D): model is Supporter {
  return model instanceof THREE.Mesh && model.morphTargetInfluences?.length === 6;
}

export function cheering(dusk: boolean, template: THREE.Group) {
  const models: Supporter[] = [];
  template.traverse((p) => {
    if (posed(p)) models.push(p);
  });
  const fabric = new THREE.MeshLambertMaterial({
    color: dusk ? 0xf9e1d6 : 0xf5f3ef,
    emissive: dusk ? 0x392032 : 0x1a2032,
    vertexColors: true,
  });
  const motion: Animation[] = [];
  const random = createViewRng(68269);
  const tint = () => {
    const k = 0.768 + random() * 0.68;
    return new THREE.Color(k, k * (0.735 + random() * 0.53), k * (0.655 + random() * 0.746));
  };
  const fill = (stand: THREE.Group, distance: number, side: number) => {
    if (!models.length) return;
    const byModel = new Map<Supporter, Place[]>();
    let previous = -1;
    const above = new Map<number, number>();
    // Local heights and pitch match the four physical treads in grandstand.pipe.
    for (let tier = 0; tier < 4; tier++)
      for (const s of [-1, 1])
        for (let j = 0; j < 9; j++) {
          let id = Math.floor(random() * models.length);
          if (id === previous) id = (id + 1) % models.length;
          if (id === above.get(s * (j + 1))) id = (id + 2) % models.length;
          above.set(s * (j + 1), id);
          previous = id;
          const model = models[id]!;
          let spots = byModel.get(model);
          if (!spots) {
            spots = [];
            byModel.set(model, spots);
          }
          const x = s * (1.039 + 0.683 * j);
          const z = 2.528 - 1.25 * tier + (random() - 0.5) * 0.152;
          const scale = 0.857 + random() * (tier === 3 ? 0.055 : 0.164);
          const base = new THREE.Matrix4().makeRotationY((random() - 0.5) * 0.265 - 0.013 * x);
          base.scale(new THREE.Vector3(scale, scale, scale));
          base.setPosition(x, 1.22 + 0.75 * tier, z);
          spots.push({
            base,
            phase: random() * Math.PI * 2,
            pulse: 4.78 + random() * 2.95,
            position: distance - side * x - 0.31 * tier,
            side,
            energy: 0.536 + 0.464 * random(),
            color: tint(),
          });
        }
    byModel.forEach((places, model) => motion.push(block(stand, model, places, fabric)));
  };
  const update: Animation = (time, excitement, focus) => {
    for (const cheer of motion) cheer(time, excitement, focus);
  };
  return { fill, update };
}
