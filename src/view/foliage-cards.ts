import * as THREE from 'three';
import { createViewRng } from './toon-utils';

export interface FoliageCardAssets {
  readonly forestMat: THREE.ShaderMaterial;
  readonly forestDeepMat: THREE.ShaderMaterial;
  readonly sakuraMat: THREE.ShaderMaterial;
  readonly sakuraBrightMat: THREE.ShaderMaterial;
  readonly clusterGeo: THREE.BufferGeometry;
  updateTime(elapsedSec: number): void;
  dispose(): void;
}

const CARD_VERT = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vCrownDir;
  void main() {
    vUv = uv;
    vCrownDir = normalize(position + vec3(0.0, 0.25, 0.0));
    vec3 p = position;
    vec4 wp0 = modelMatrix * vec4(p, 1.0);
    // Gentle painterly breeze rustle on outer leaf tips
    float sway = sin(uTime * 1.9 + wp0.x * 0.22 + wp0.z * 0.19) * 0.065;
    p.x += sway * (uv.y - 0.3);
    p.z += cos(uTime * 1.5 + wp0.z * 0.25) * 0.045 * (uv.y - 0.3);
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// Outputs TRUE linear-space colors + crisp alpha cutout for painterly Ghibli/Uma Musume foliage!
const CARD_FRAG = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uLitTint;
  uniform vec3 uShadeTint;
  uniform vec3 uSunDir;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vCrownDir;

  vec3 toLin(vec3 srgb) {
    return pow(max(srgb, vec3(0.0)), vec3(2.2));
  }

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    if (tex.a < 0.44) discard;

    vec3 L = normalize(uSunDir);
    float ndl = dot(normalize(vCrownDir), L) * 0.5 + 0.5;
    float heightLight = smoothstep(-0.65, 0.78, vCrownDir.y);
    float tone = smoothstep(0.28, 0.78, ndl * 0.54 + heightLight * 0.46);

    vec3 texLin = toLin(tex.rgb);
    vec3 col = texLin * mix(uShadeTint, uLitTint, tone);
    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Procedurally paints a crisp 512x512 alpha-cutout broadleaf foliage sprig cluster texture.
 * Looks genuinely painted with overlapping sunlit leaf tips and shaded cool core depth!
 */
const createLeafClusterTexture = (seed: number, isSakura: boolean): THREE.CanvasTexture => {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rng = createViewRng(seed);

  ctx.clearRect(0, 0, size, size);

  const cx = size * 0.5;
  const cy = size * 0.52;
  const palette = isSakura
    ? ['#c26b9a', '#e88fb8', '#ffb7d5', '#ffd8e8', '#fff4f9']
    : ['#1f6e44', '#2a8f4c', '#44b856', '#72da5a', '#a8ef68'];

  // Layer 1: dense shaded inner canopy mass
  for (let i = 0; i < 88; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = Math.pow(rng(), 0.7) * size * 0.34;
    const lx = cx + Math.cos(ang) * rad;
    const ly = cy + Math.sin(ang) * rad * 0.9;
    const w = 28 + rng() * 34;
    const h = w * (isSakura ? 0.85 : 0.62);
    const shadeIdx = Math.min(2, Math.floor((1 - (ly / size)) * 2.5));
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang + (rng() - 0.5) * 1.2);
    ctx.fillStyle = palette[shadeIdx]!;
    ctx.beginPath();
    ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Layer 2: outer jagged painted leaf silhouettes / cherry blossom petals!
  for (let i = 0; i < 115; i++) {
    const ang = rng() * Math.PI * 2;
    const rad = size * (0.14 + rng() * 0.28);
    const lx = cx + Math.cos(ang) * rad;
    const ly = cy + Math.sin(ang) * rad * 0.88 - 10;
    const topBias = Math.max(0, 1 - ly / size);
    const cIdx = Math.min(
      palette.length - 1,
      Math.max(0, Math.floor(topBias * (palette.length - 0.4) + rng() * 1.2)),
    );
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(ang + (rng() - 0.5) * 1.4);
    ctx.fillStyle = palette[cIdx]!;
    if (isSakura) {
      // Cute 5-petal blossom cluster silhouette!
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(pa) * 11, Math.sin(pa) * 11, 11, 8, pa, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Tapered painted broadleaf sprig!
      const len = 26 + rng() * 22;
      const wid = 13 + rng() * 11;
      ctx.beginPath();
      ctx.moveTo(-len * 0.5, 0);
      ctx.quadraticCurveTo(0, -wid, len * 0.65, 0);
      ctx.quadraticCurveTo(0, wid, -len * 0.5, 0);
      ctx.fill();
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace; // Raw sRGB values converted cleanly via toLin() in CARD_FRAG!
  tex.needsUpdate = true;
  return tex;
};

/**
 * Builds a single merged 6-plane intersecting curved alpha-card crown cluster geometry.
 * Replaces bare smooth spheres with rich airy hand-painted silhouettes from ALL 360° angles!
 */
const createFoliageClusterGeometry = (): THREE.BufferGeometry => {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vBase = 0;

  const cards: readonly { rotY: number; tiltX: number; ox: number; oy: number; oz: number; scl: number }[] = [
    { rotY: 0, tiltX: 0.14, ox: 0, oy: 0.08, oz: 0, scl: 2.35 },
    { rotY: Math.PI / 3, tiltX: -0.18, ox: 0.25, oy: 0.02, oz: 0.12, scl: 2.25 },
    { rotY: (2 * Math.PI) / 3, tiltX: 0.2, ox: -0.24, oy: -0.04, oz: 0.14, scl: 2.28 },
    { rotY: Math.PI / 6, tiltX: 0.72, ox: 0.1, oy: 0.42, oz: -0.1, scl: 2.15 },
    { rotY: -Math.PI / 4, tiltX: -0.68, ox: -0.12, oy: -0.26, oz: -0.14, scl: 2.05 },
    { rotY: Math.PI * 0.5, tiltX: 1.25, ox: 0, oy: 0.22, oz: 0, scl: 2.1 },
  ];

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  for (const c of cards) {
    e.set(c.tiltX, c.rotY, 0);
    q.setFromEuler(e);
    pos.set(c.ox, c.oy, c.oz);
    scl.set(c.scl, c.scl, c.scl);
    m.compose(pos, q, scl);

    // Gently arched 2x2 quad card so silhouettes feel plush and sculptural
    const corners: readonly [number, number, number, number, number][] = [
      [-0.5, -0.5, -0.08, 0, 0],
      [0, -0.5, 0.08, 0.5, 0],
      [0.5, -0.5, -0.08, 1, 0],
      [-0.5, 0.5, -0.08, 0, 1],
      [0, 0.5, 0.12, 0.5, 1],
      [0.5, 0.5, -0.08, 1, 1],
    ];
    for (const [cx, cy, cz, u, v] of corners) {
      tmp.set(cx, cy, cz).applyMatrix4(m);
      positions.push(tmp.x, tmp.y, tmp.z);
      uvs.push(u, v);
    }
    indices.push(
      vBase, vBase + 1, vBase + 3,
      vBase + 1, vBase + 4, vBase + 3,
      vBase + 1, vBase + 2, vBase + 4,
      vBase + 2, vBase + 5, vBase + 4,
    );
    vBase += 6;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
};

export const createFoliageCardAssets = (): FoliageCardAssets => {
  const leafTex = createLeafClusterTexture(31415, false);
  const sakuraTex = createLeafClusterTexture(27182, true);
  const clusterGeo = createFoliageClusterGeometry();
  const sunDir = new THREE.Vector3(0.48, 0.68, -0.55).normalize();

  const makeMat = (
    map: THREE.CanvasTexture,
    litHex: number,
    shadeHex: number,
  ): THREE.ShaderMaterial =>
    new THREE.ShaderMaterial({
      vertexShader: CARD_VERT,
      fragmentShader: CARD_FRAG,
      uniforms: {
        uMap: { value: map },
        uLitTint: { value: new THREE.Color(litHex) },
        uShadeTint: { value: new THREE.Color(shadeHex) },
        uSunDir: { value: sunDir },
        uTime: { value: 0 },
      },
      side: THREE.DoubleSide,
    });

  const forestMat = makeMat(leafTex, 0xd8f8be, 0x5c9a76);
  const forestDeepMat = makeMat(leafTex, 0xbbe8a8, 0x457d62);
  const sakuraMat = makeMat(sakuraTex, 0xfff8fb, 0xd496b8);
  const sakuraBrightMat = makeMat(sakuraTex, 0xffffff, 0xe4afc9);

  return {
    forestMat,
    forestDeepMat,
    sakuraMat,
    sakuraBrightMat,
    clusterGeo,
    updateTime(elapsedSec) {
      forestMat.uniforms.uTime!.value = elapsedSec;
      forestDeepMat.uniforms.uTime!.value = elapsedSec;
      sakuraMat.uniforms.uTime!.value = elapsedSec;
      sakuraBrightMat.uniforms.uTime!.value = elapsedSec;
    },
    dispose() {
      leafTex.dispose();
      sakuraTex.dispose();
      clusterGeo.dispose();
      forestMat.dispose();
      forestDeepMat.dispose();
      sakuraMat.dispose();
      sakuraBrightMat.dispose();
    },
  };
};
