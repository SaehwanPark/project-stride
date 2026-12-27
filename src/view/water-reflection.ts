import * as THREE from 'three';
import type { RunnerSnapshot } from '@shared/index';

import { BAY_LAYER } from './bay-reflection';
import type { CompiledTrack } from '@sim/track-math';

// Only the visible field and sky join the course reflection. No contact decals or PB.
export const WATER_LAYER = 3;

export const waterReflection = (track: CompiledTrack) => {
  const bed = [track.samples, ...track.branchList.map((b) => b.samples)].flatMap((lane) =>
    lane.filter((sample) => sample.surface === 'shallow_water'),
  );
  const reverse = new THREE.Matrix4().makeScale(-1, 1, 1);
  const clip = new THREE.Plane();
  const shore = new THREE.Vector3();
  const target = new THREE.WebGLRenderTarget(768, 432);
  const mirror = new THREE.PerspectiveCamera();
  mirror.matrixAutoUpdate = false;
  mirror.matrixWorldAutoUpdate = false;
  mirror.layers.set(WATER_LAYER);
  mirror.layers.enable(BAY_LAYER);
  const plane = new THREE.Matrix4();
  const uniform = {
    bankView: { value: target.texture },
    reflected: { value: new THREE.Matrix4() },
    reflection: { value: 0 },
  };
  const previous = new THREE.Color();
  return {
    uniform,
    draw(
      renderer: THREE.WebGLRenderer,
      scene: THREE.Scene,
      camera: THREE.Camera,
      focus?: RunnerSnapshot,
    ) {
      uniform.reflection.value = 0;
      if (!focus) return;
      // Ease into reflections before crossing the dry/wet boundary.
      let p = focus.worldPos,
        up = focus.up,
        gap = 0;
      if (focus.surface !== 'shallow_water') {
        gap = 48;
        for (const sample of bed) {
          const delta = shore.copy(focus.worldPos).distanceTo(sample.position);
          if (delta >= gap) continue;
          p = sample.position;
          up = sample.up;
          gap = delta;
        }
        if (gap >= 48) return;
      }
      const { x, y, z } = up;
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
      mirror.matrixWorld.multiplyMatrices(plane, camera.matrixWorld).multiply(reverse);
      mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert();
      uniform.reflected.value.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
      const saved = renderer.getRenderTarget();
      const bg = scene.background;
      const old = renderer.clippingPlanes;
      clip.normal.set(x, y, z);
      clip.constant = -d / 2;
      const shadow = renderer.shadowMap.autoUpdate;
      const alpha = renderer.getClearAlpha();
      renderer.getClearColor(previous);
      try {
        scene.background = null;
        renderer.clippingPlanes = [clip];
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(target);
        renderer.setClearColor(0x538fb5, 1);
        renderer.render(scene, mirror);
        uniform.reflection.value = 1 - THREE.MathUtils.smoothstep(gap, 14, 48);
      } finally {
        renderer.setClearColor(previous, alpha);
        renderer.setRenderTarget(saved);
        renderer.shadowMap.autoUpdate = shadow;
        renderer.clippingPlanes = old;
        scene.background = bg;
      }
    },
    dispose() {
      target.dispose();
    },
  };
};
