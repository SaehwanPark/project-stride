import * as THREE from 'three';

let sharedToonRamp: THREE.DataTexture | null = null;
let sharedOutlineMat: THREE.MeshBasicMaterial | null = null;

/**
 * Shared 3-band crisp anime cel-shading gradient map (shadow / mid / lit).
 * Mirrors Uma Musume / Cygames stylized shading without muddy PBR falloff.
 */
export const getAnimeToonRamp = (): THREE.DataTexture => {
  if (sharedToonRamp) return sharedToonRamp;
  // 4 texels: deep shadow (cool warm-balanced), midtone, crisp lit, slight highlight
  const data = new Uint8Array([
    142, 142, 152, 255,
    206, 206, 212, 255,
    252, 252, 250, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  sharedToonRamp = tex;
  return tex;
};

/** Warm deep indigo-plum anime ink outline material (never pure dead black). */
export const getOutlineMaterial = (): THREE.MeshBasicMaterial => {
  if (sharedOutlineMat) return sharedOutlineMat;
  sharedOutlineMat = new THREE.MeshBasicMaterial({
    color: 0x261d3a,
    side: THREE.BackSide,
  });
  return sharedOutlineMat;
};

/**
 * Create an anime cel-shaded material backed by the shared 3-band ramp.
 */
export const createAnimeToonMaterial = (
  colorHex: number,
  options?: {
    map?: THREE.Texture;
    emissive?: number;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
    side?: THREE.Side;
  },
): THREE.MeshToonMaterial =>
  new THREE.MeshToonMaterial({
    color: colorHex,
    gradientMap: getAnimeToonRamp(),
    map: options?.map ?? null,
    emissive: options?.emissive ?? 0x000000,
    emissiveIntensity: options?.emissiveIntensity ?? 0,
    transparent: options?.transparent ?? false,
    opacity: options?.opacity ?? 1,
    side: options?.side ?? THREE.FrontSide,
  });

/**
 * Adds a thin inverted-hull silhouette outline child to a mesh.
 * Gives characters the unmistakable crisp Japanese anime 3D contour.
 */
export const addAnimeOutline = (
  mesh: THREE.Mesh,
  thickness = 1.055,
  skipIfGhost = false,
): THREE.Mesh | null => {
  if (skipIfGhost) return null;
  const outline = new THREE.Mesh(mesh.geometry, getOutlineMaterial());
  outline.scale.setScalar(thickness);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return outline;
};

/**
 * Deterministic lightweight hash PRNG for procedural textures/props in view layer.
 */
export const createViewRng = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};
