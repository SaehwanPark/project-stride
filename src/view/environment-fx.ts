import type { RaceMetric } from '@sim/course-scale';
import type { StageDefinition } from '@shared/index';
import { buildCoastalSailboats } from './coast/regatta';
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

export const createEnvironmentFx = (
  sunDirection: THREE.Vector3,
  biome: StageDefinition['biome'],
  metric: RaceMetric,
): EnvironmentFxHandle => {
  const group = new THREE.Group();
  const dusk = biome === 'sunset_harbor';
  const sunDirNorm = sunDirection.clone().normalize();

  const sky = createSky(sunDirNorm, dusk);
  group.add(sky.mesh);

  const sea = biome === 'test_oval' ? null : createSea(sunDirNorm, dusk);
  if (sea) group.add(sea.mesh);
  const sailboats = sea && !dusk ? buildCoastalSailboats(metric) : null;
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
