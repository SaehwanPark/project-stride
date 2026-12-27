import * as THREE from 'three';
import type { CompiledTrack } from '@sim/track-math';

// Only immobile course furniture is projected on the road. Moving skinned
// meshes still use the nearby sun camera at full resolution.
export const FURNITURE_LAYER = 5;

const sunProjection = (track: CompiledTrack, dusk: boolean) => {
  const dir = new THREE.Vector3(
    dusk ? -1 : 0.48,
    dusk ? 0.19 : 0.68,
    dusk ? -0.1 : -0.55,
  ).normalize();
  const camera = new THREE.OrthographicCamera();
  camera.position.copy(dir).multiplyScalar(1100);
  camera.lookAt(0, 0, 0);
  camera.layers.set(FURNITURE_LAYER);
  camera.updateMatrixWorld();
  // Fit the receivers in light space, independently of which runner we follow.
  const area = new THREE.Box3();
  const sample = new THREE.Vector3();
  for (const { vertices } of track.decks) {
    for (let i = 0; i < vertices.length; i += 3)
      area.expandByPoint(sample.fromArray(vertices, i).applyMatrix4(camera.matrixWorldInverse));
  }
  area.expandByScalar(3.43);
  camera.left = area.min.x;
  camera.right = area.max.x;
  camera.top = area.max.y;
  camera.bottom = area.min.y;
  camera.near = -area.max.z - 280;
  camera.far = -area.min.z + 25;
  camera.updateProjectionMatrix();
  return camera;
};
export const staticShade = (track: CompiledTrack, dusk: boolean) => {
  const camera = sunProjection(track, dusk);
  const width = 4096,
    height = dusk ? 2048 : 3072;
  const tex = new THREE.WebGLRenderTarget(width, height, {
    format: THREE.RedFormat,
    depthTexture: new THREE.DepthTexture(width, height, THREE.UnsignedIntType),
  });
  const mat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const active = { value: 0 };
  const matrix = new THREE.Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  );
  let ready = false;
  return {
    uniforms: {
      dawn: { value: matrix },
      frozenShadow: { value: tex.depthTexture },
      activeLight: active,
    },
    // Wait until async props have been loaded and batched.
    finish() {
      ready = true;
    },
    paint(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
      if (!ready || active.value) return;
      const ratio = Math.min(1, renderer.capabilities.maxTextureSize / width);
      if (ratio < 1) tex.setSize(Math.floor(width * ratio), Math.floor(height * ratio));
      const auto = renderer.shadowMap.autoUpdate,
        old = renderer.getRenderTarget(),
        prior = scene.overrideMaterial,
        bg = scene.background;
      try {
        renderer.shadowMap.autoUpdate = false;
        scene.overrideMaterial = mat;
        scene.background = null;
        renderer.setRenderTarget(tex);
        renderer.clear();
        renderer.render(scene, camera);
        active.value = 1;
      } finally {
        renderer.setRenderTarget(old);
        scene.overrideMaterial = prior;
        scene.background = bg;
        renderer.shadowMap.autoUpdate = auto;
      }
    },
    dispose() {
      mat.dispose();
      tex.dispose();
    },
  };
};
