import type { StageDefinition } from '@shared/index';
import { createSea } from './sea';
import { BAY_LAYER } from './bay-reflection';
import { createSky } from './sky';
import { buildDriftingPetals } from './petals';
import { disposeScenery } from './static-scenery';
import * as THREE from 'three';

export interface EnvironmentFxHandle {
  readonly group: THREE.Group;
  update(elapsedSec: number, cameraPos: THREE.Vector3): void;
  reflect(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera): void;
  dispose(): void;
}

const buildCoastalSailboats = (): {
  group: THREE.Group;
  update: (elapsedSec: number) => void;
} => {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshToonMaterial({ color: 0xfdfdfd });
  const trimMat = new THREE.MeshToonMaterial({ color: 0x0284c7 });
  const sailPalette = [0xffffff, 0xfef3c7, 0xfee2e2];

  const boats: { pivot: THREE.Group; baseY: number; phase: number }[] = [];
  const placements: readonly [number, number, number, number][] = [
    [-210, -280, 1.4, 0.8],
    [120, -324, 1.3, 2.2],
    [410, -140, 1.6, 3.8],
    [382, -438, 1.5, 1.4],
    [-160, 20, 1.25, 0.4],
    [220, 240, 1.5, 2.9],
  ];

  placements.forEach(([x, z, scale, yaw], idx) => {
    const boat = new THREE.Group();
    boat.position.set(x, -4.04, z);
    boat.rotation.y = yaw;
    boat.scale.setScalar(scale);

    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.5, 8.8), hullMat);
    hull.position.y = 0.6;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.35, 8.9), trimMat);
    stripe.position.y = 0.95;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 12.5, 8), hullMat);
    mast.position.set(0, 7.2, 0.2);

    const sailMat = new THREE.MeshToonMaterial({
      color: sailPalette[idx % sailPalette.length]!,
      side: THREE.DoubleSide,
    });
    const mainSail = new THREE.Mesh(new THREE.ConeGeometry(3.8, 10.2, 3), sailMat);
    mainSail.scale.set(0.12, 1, 1);
    mainSail.position.set(0, 7.4, -1.6);

    const jibSail = new THREE.Mesh(new THREE.ConeGeometry(2.6, 8.2, 3), sailMat);
    jibSail.scale.set(0.12, 1, 1);
    jibSail.position.set(0, 6.4, 2.2);

    boat.add(hull, stripe, mast, mainSail, jibSail);
    group.add(boat);
    boats.push({ pivot: boat, baseY: -4.04, phase: idx * 1.3 });
  });

  return {
    group,
    update(elapsedSec) {
      for (const b of boats) {
        b.pivot.position.y = b.baseY + Math.sin(elapsedSec * 1.4 + b.phase) * 0.28;
        b.pivot.rotation.z = Math.sin(elapsedSec * 1.1 + b.phase) * 0.05;
      }
    },
  };
};

export const createEnvironmentFx = (
  sunDirection: THREE.Vector3,
  biome: StageDefinition['biome'],
): EnvironmentFxHandle => {
  const group = new THREE.Group();
  const dusk = biome === 'sunset_harbor';
  const sunDirNorm = sunDirection.clone().normalize();

  const sky = createSky(sunDirNorm, dusk);
  group.add(sky.mesh);

  const sea = biome === 'test_oval' ? null : createSea(sunDirNorm, dusk);
  if (sea) group.add(sea.mesh);
  const sailboats = sea && !dusk ? buildCoastalSailboats() : null;
  if (sailboats) {
    group.add(sailboats.group);
    sailboats.group.traverse((item) => item.layers.enable(BAY_LAYER));
  }

  const petals = dusk ? null : buildDriftingPetals();
  if (petals) group.add(petals.mesh);

  return {
    group,
    reflect(renderer, scene, camera) {
      sea?.reflect(renderer, scene, camera);
    },
    update(elapsedSec, cameraPos) {
      sky.update(elapsedSec, cameraPos);
      sea?.update(elapsedSec);
      sailboats?.update(elapsedSec);
      petals?.update(elapsedSec, cameraPos);
    },
    dispose() {
      sea?.dispose();
      sky.dispose();
      disposeScenery(group);
    },
  };
};
