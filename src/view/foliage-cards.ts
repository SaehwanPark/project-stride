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
    #ifdef USE_INSTANCING
      mat4 plant = modelMatrix * instanceMatrix;
    #else
      mat4 plant = modelMatrix;
    #endif
    vec4 wp0 = plant * vec4(p, 1.0);
    // Gentle painterly breeze rustle on outer leaf tips
    float sway = sin(uTime * 1.9 + wp0.x * 0.22 + wp0.z * 0.19) * 0.065;
    p.x += sway * (uv.y - 0.3);
    p.z += cos(uTime * 1.5 + wp0.z * 0.25) * 0.045 * (uv.y - 0.3);
    vec4 wp = plant * vec4(p, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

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
    float distanceFade = smoothstep(11.0, 114.0, length(vWorldPos - cameraPosition));
    col = mix(col, vec3(0.213, 0.425, 0.536), distanceFade * 0.38);
    col += vec3(0.004, 0.012, 0.021);
    gl_FragColor = vec4(col, 1.0);
  }
`;

// Draw shaded leaves behind the sunlit tips. The same cutout is used on all six planes.
const createLeafClusterTexture = (seed: number, isSakura: boolean) => {
  const map = document.createElement('canvas');
  map.width = map.height = 640;
  const r = map.getContext('2d');
  if (!r) return new THREE.CanvasTexture(map);
  const roll = createViewRng(seed);
  const palette = isSakura
    ? ['#60304d', '#ab547b', '#e07895', '#ef9fb0', '#ffc1cb', '#ffd6ca', '#fff1eb']
    : ['#173246', '#115040', '#1c7952', '#3c9a5b', '#7ec054', '#adde50', '#e5ed94'];
  const stroke = (t: number, x: number, y: number, radius: number, height: number, a: number) => {
    r.fillStyle = palette[Math.min(6, Math.max(0, t | 0))] ?? '#ffffff';
    r.beginPath();
    r.ellipse(x, y, radius, height, a, 0, Math.PI * 2);
    r.fill();
  };
  const tuft = (x: number, y: number, z: number, a: number, t: number) => {
    stroke(t, x, y, z * 0.93, z * 0.71, a);
    for (let i = 0; i < 64; i++) {
      const u = roll() * 2 - 1;
      const level = i / 64;
      const h = (1 - 2 * level) * Math.sqrt(1 - u * u);
      const l = x + u * z,
        h1 = y + h * z * 0.848;
      const tone = t + level * 2.54 + 0.881 * roll();
      const rad = z * (0.137 + 0.174 * roll());
      if (!isSakura) {
        stroke(tone, l, h1, rad * 1.22, rad * 0.477, a * 0.31 + u);
        stroke(tone - 0.87, l + 1, h1 + 4, rad * 0.88, rad * 0.31, -a * 0.228 + u);
      } else {
        stroke(tone, l, h1, rad, rad * 0.72, a * 0.41);
        stroke(tone + 0.38, l, h1, rad * 0.74, rad * 0.991, 1.2 + u);
        if (i % 2 === 0) stroke(6, l, h1, 1.433, 2.14, u);
      }
    }
  };
  for (let i = 0; i < 132; i++) {
    const a = 2.39 * i;
    const q = i / 132;
    const y = 531 - 409 * q + 35 * roll();
    const x = 320 + Math.sin(a) * (146 + 61 * roll()) * Math.sqrt(1 - (q * 2 - 1) ** 2);
    tuft(x, y, 41 + 29 * roll(), a % Math.PI, q * 2.89 + 0.73 * roll());
  }
  for (let j = 0; j < 63; j++) {
    const a = 2.39 * j;
    const x = 320 + 236 * Math.cos(a),
      y = 320 + 212 * Math.sin(a);
    tuft(x, y, 17 + roll() * 34, a, 1.514 + roll() * 1.133 - 1.397 * Math.sin(a));
  }
  return new THREE.CanvasTexture(map);
};

const createFoliageClusterGeometry = (): THREE.BufferGeometry => {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vBase = 0;

  const cards: readonly {
    rotY: number;
    tiltX: number;
    ox: number;
    oy: number;
    oz: number;
    scl: number;
  }[] = [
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
      vBase,
      vBase + 1,
      vBase + 3,
      vBase + 1,
      vBase + 4,
      vBase + 3,
      vBase + 1,
      vBase + 2,
      vBase + 4,
      vBase + 2,
      vBase + 5,
      vBase + 4,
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
    },
  };
};
