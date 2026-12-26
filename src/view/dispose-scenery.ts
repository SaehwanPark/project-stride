import * as THREE from 'three';

/** Material maps here belong to the course. Keep the global toon ramp and scene environment. */
export const disposeScenery = (root: THREE.Object3D) => {
  const assets = new Set<{ dispose(): void }>();
  root.traverse((part) => {
    if (!(part instanceof THREE.Mesh)) return;
    if (part instanceof THREE.InstancedMesh) assets.add(part);
    assets.add(part.geometry);
    for (const material of Array.isArray(part.material) ? part.material : [part.material]) {
      assets.add(material);
      if (material.map) assets.add(material.map);
    }
  });
  for (const asset of assets) asset.dispose();
};
