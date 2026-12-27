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

/** Keep culling local. A rail on the far side of the bay should never keep the whole ring alive. */
export const batchScenery = (root: THREE.Group, foliage: THREE.BufferGeometry) => {
  root.updateMatrixWorld(true);
  const cells = new Map<string, THREE.Mesh[]>();
  const inverse = root.matrixWorld.clone().invert();
  root.traverse((item) => {
    if (
      !(item instanceof THREE.Mesh) ||
      item instanceof THREE.InstancedMesh ||
      item instanceof THREE.SkinnedMesh ||
      item.children.length ||
      item.morphTargetInfluences ||
      item.userData.baseRotY !== undefined ||
      !item.visible ||
      item.matrixWorld.determinant() <= 0
    )
      return;
    const material = item.material;
    if (
      Array.isArray(material) ||
      material.transparent ||
      (material instanceof THREE.ShaderMaterial && item.geometry !== foliage)
    )
      return;
    const { elements } = item.matrixWorld;
    const key = [
      item.layers.mask,
      item.geometry.id,
      material.id,
      item.renderOrder,
      item.castShadow,
      item.receiveShadow,
      Math.floor(elements[12]! / 44),
      Math.floor(elements[14]! / 44),
    ].join('/');
    const cell = cells.get(key);
    if (cell) cell.push(item);
    else cells.set(key, [item]);
  });
  // Sharing a material between plain and instanced draws makes Three reselect
  // its shader program on every transition. Keep a variant only for mixed cells.
  const plain = new Set<THREE.Material>();
  for (const cell of cells.values()) {
    if (cell.length < 3) plain.add(cell[0]!.material as THREE.Material);
  }
  const variants = new Map<THREE.Material, THREE.Material>();
  const instanced = (material: THREE.Material) => {
    if (!plain.has(material)) return material;
    const prior = variants.get(material);
    if (prior) return prior;
    const variant = material.clone();
    if (variant instanceof THREE.ShaderMaterial && material instanceof THREE.ShaderMaterial) {
      variant.uniforms = material.uniforms;
    }
    variants.set(material, variant);
    return variant;
  };
  const local = new THREE.Matrix4();
  for (const cell of cells.values()) {
    if (cell.length < 3) continue;
    const base = cell[0]!;
    const batch = new THREE.InstancedMesh(
      base.geometry,
      instanced(base.material as THREE.Material),
      cell.length,
    );
    batch.layers.mask = base.layers.mask;
    batch.castShadow = base.castShadow;
    batch.receiveShadow = base.receiveShadow;
    batch.renderOrder = base.renderOrder;
    cell.forEach((item, i) => {
      batch.setMatrixAt(i, local.multiplyMatrices(inverse, item.matrixWorld));
      item.removeFromParent();
    });
    batch.computeBoundingSphere();
    root.add(batch);
  }
  root.updateMatrixWorld(true);
};
