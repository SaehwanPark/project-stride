import * as THREE from 'three';

export const SEA_LEVEL = -3.8;
export const BAY_LAYER = 4;

// Layer 3 reflects the field in a flooded lane. Only course meshes and
// vessels can enter the bay reflection, never the runners or a PB.
export const includeInBay = (part: THREE.Object3D) => {
  if (!(part instanceof THREE.Mesh)) return;
  const material: THREE.Material | THREE.Material[] = part.material;
  if (Array.isArray(material) ? material.every((m) => m.transparent) : material.transparent) return;
  const geometry: THREE.BufferGeometry = part.geometry;
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  if (part instanceof THREE.InstancedMesh || (geometry.boundingSphere?.radius ?? 0) > 2)
    part.layers.enable(BAY_LAYER);
};

export const bayReflection = () => {
  const mirror = new THREE.PerspectiveCamera();
  mirror.layers.set(BAY_LAYER);
  mirror.matrixAutoUpdate = false;
  mirror.matrixWorldAutoUpdate = false;
  const flip = new THREE.Matrix4().makeScale(1, -1, 1).setPosition(0, 2 * SEA_LEVEL, 0);
  const buffer = new THREE.WebGLRenderTarget(512, 288);
  const clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -SEA_LEVEL)];
  // Keep a right-handed frame for face culling. Project the water
  // coordinates with this same camera to preserve the reflected image.
  const reverse = new THREE.Matrix4().makeScale(-1, 1, 1);
  const uniform = { bay: { value: buffer.texture }, surfaceView: { value: new THREE.Matrix4() } };
  const previous = new THREE.Color();
  return {
    uniform,
    draw(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
      mirror.projectionMatrix.copy(camera.projectionMatrix);
      mirror.matrixWorld.multiplyMatrices(flip, camera.matrixWorld).multiply(reverse);
      mirror.matrixWorldInverse.copy(mirror.matrixWorld).invert();
      uniform.surfaceView.value.multiplyMatrices(
        mirror.projectionMatrix,
        mirror.matrixWorldInverse,
      );
      const saved = renderer.getRenderTarget();
      const old = renderer.clippingPlanes;
      const bg = scene.background;
      const alpha = renderer.getClearAlpha();
      renderer.getClearColor(previous);
      const shadow = renderer.shadowMap.autoUpdate;
      try {
        scene.background = null;
        renderer.clippingPlanes = clip;
        renderer.shadowMap.autoUpdate = false;
        renderer.setRenderTarget(buffer);
        renderer.setClearColor(0, 0);
        renderer.render(scene, mirror);
      } finally {
        renderer.setClearColor(previous, alpha);
        renderer.setRenderTarget(saved);
        renderer.shadowMap.autoUpdate = shadow;
        renderer.clippingPlanes = old;
        scene.background = bg;
      }
    },
    dispose() {
      buffer.dispose();
    },
  };
};
