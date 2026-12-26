import * as THREE from 'three';
import type { RunnerSnapshot } from '@shared/index';

// Only the visible articulated bodies, never the PB, a contact decal or the film itself.
export const WATER_LAYER = 3;

export const waterReflection = () => {
  const target = new THREE.WebGLRenderTarget(384, 216);
  const mirror = new THREE.PerspectiveCamera();
  mirror.matrixAutoUpdate = false;
  mirror.matrixWorldAutoUpdate = false;
  mirror.layers.set(WATER_LAYER);
  const plane = new THREE.Matrix4();
  const uniform = {
    silhouette: { value: target.texture },
    reflected: { value: new THREE.Matrix4() },
    reflection: { value: 0 },
  };
  const ink = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const previous = new THREE.Color();
  let primed = false;
  return {
    uniform,
    draw(
      renderer: THREE.WebGLRenderer,
      scene: THREE.Scene,
      camera: THREE.Camera,
      focus?: RunnerSnapshot,
    ) {
      uniform.reflection.value = 0;
      // Allocate the target and draw the silhouette once on the first preview.
      // Its override material isn't compiled by the normal scene warm-up.
      const wet = focus?.surface === 'shallow_water';
      if (!focus || (primed && !wet)) return;
      const { x, y, z } = focus.up;
      const p = focus.worldPos;
      const d = 2 * (x * p.x + y * (p.y + 0.071) + z * p.z);
      // Reflect this frame's camera through the banked local water plane.
      plane.set(
        1 - 2 * x * x,
        -2 * x * y,
        -2 * x * z,
        d * x,
        -2 * y * x,
        1 - 2 * y * y,
        -2 * y * z,
        d * y,
        -2 * z * x,
        -2 * z * y,
        1 - 2 * z * z,
        d * z,
        0,
        0,
        0,
        1,
      );
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      mirror.matrixWorld.multiplyMatrices(plane, camera.matrixWorld);
      mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert();
      uniform.reflected.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
      const saved = renderer.getRenderTarget();
      const bg = scene.background;
      const old = scene.overrideMaterial;
      const shadow = renderer.shadowMap.autoUpdate;
      const alpha = renderer.getClearAlpha();
      renderer.getClearColor(previous);
      try {
        scene.background = null;
        scene.overrideMaterial = ink;
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(target);
        renderer.setClearColor(0, 0);
        renderer.render(scene, mirror);
        primed = true;
        uniform.reflection.value = wet ? 1 : 0;
      } finally {
        renderer.setClearColor(previous, alpha);
        renderer.setRenderTarget(saved);
        renderer.shadowMap.autoUpdate = shadow;
        scene.overrideMaterial = old;
        scene.background = bg;
      }
    },
    dispose() {
      ink.dispose();
      target.dispose();
    },
  };
};
