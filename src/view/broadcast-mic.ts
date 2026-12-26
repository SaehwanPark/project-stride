import type { RunnerSnapshot } from '@shared/index';
import type { PerspectiveCamera } from 'three';

/** Project into camera space, including the reversal on front-facing shots. */
export const atMicrophone = (camera: PerspectiveCamera, runner: RunnerSnapshot) => {
  const { x, y, z } = runner.worldPos;
  const m = camera.matrixWorldInverse.elements;
  const lateral = m[0] * x + m[4] * (y + 0.9) + m[8] * z + m[12];
  const depth = -(m[2] * x + m[6] * (y + 0.9) + m[10] * z + m[14]);
  const distance = Math.hypot(camera.position.x - x, camera.position.y - y, camera.position.z - z);
  const halfWidth = Math.tan((camera.fov * Math.PI) / 360) * Math.max(1, depth) * camera.aspect;
  return {
    pan: 0.92 * Math.tanh((1.7 * lateral) / halfWidth),
    gain: (depth > 0 ? 1 : 0.32) / (1 + 0.17 * Math.max(0, distance - 2.8)),
  };
};
