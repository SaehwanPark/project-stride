import * as THREE from 'three';
import type { steelwork } from './steelwork';

export const axisHeight = 40.65;
export const orbit = 30.8;
export const turn = Math.PI * 2;
export const period = 300;

// Wheel and cabin transforms are evaluated from tape time, including jumps and rewinds.
// Rotate the hang points, never the floors of the cars.
export function bearing(
  root: THREE.Group,
  rim: ReturnType<typeof steelwork>,
  cars: THREE.InstancedMesh,
) {
  const axle = new THREE.Group();
  axle.name = 'Giant wheel';
  axle.position.set(-133, axisHeight, -107);
  root.add(axle);
  rim.install(axle, 'Rotor');
  const rotating = [...axle.children];
  cars.name = 'Gondolas';
  axle.add(cars);
  axle.updateMatrixWorld(true);
  cars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const pose = new THREE.Matrix4();
  const move = (time: number) => {
    const angle = (time * turn) / period;
    for (const part of rotating) {
      part.matrixAutoUpdate = false;
      part.matrix.makeRotationX(angle);
      part.matrixWorld.multiplyMatrices(axle.matrixWorld, part.matrix);
    }
    for (let i = 0; i < cars.count; i++) {
      const a = angle + (i * turn) / cars.count;
      pose.makeTranslation(0, orbit * Math.cos(a), orbit * Math.sin(a));
      cars.setMatrixAt(i, pose);
    }
    cars.instanceMatrix.needsUpdate = true;
  };
  move(0);
  // Every cabin has the same orientation and radius throughout the lap.
  cars.geometry.computeBoundingSphere();
  const shape = cars.geometry.boundingSphere;
  if (shape) cars.boundingSphere = new THREE.Sphere(shape.center.clone(), shape.radius + orbit);
  return move;
}
