import * as THREE from 'three';
import { type VRM, MToonMaterial } from '@pixiv/three-vrm';
import { createViewRng } from './toon-utils';

export type MToonPartKind = 'skin' | 'face' | 'hair' | 'cloth' | 'metal' | 'shoe_sole';

export interface MToonPreset {
  readonly shadingToonyFactor: number;
  readonly shadingShiftFactor: number;
  readonly giEqualizationFactor: number;
  readonly rimLift: number;
  readonly rimFresnelPower: number;
  readonly outlineWidthMeters: number;
  readonly matcapFactor: number;
  readonly angelRingFactor: number;
}

/**
 * Exact MToon 1.0 parameter presets derived from docs/04-visual-animation-spec.md §2.1.
 */
export const MTOON_PRESETS: Readonly<Record<MToonPartKind, MToonPreset>> = {
  skin: {
    shadingToonyFactor: 0.78,
    shadingShiftFactor: -0.08,
    giEqualizationFactor: 0.56,
    rimLift: 0.22,
    rimFresnelPower: 4.0,
    outlineWidthMeters: 0.0016,
    matcapFactor: 0.0,
    angelRingFactor: 0.0,
  },
  face: {
    shadingToonyFactor: 0.76,
    shadingShiftFactor: -0.14,
    giEqualizationFactor: 0.64,
    rimLift: 0.16,
    rimFresnelPower: 4.2,
    outlineWidthMeters: 0.0014,
    matcapFactor: 0.0,
    angelRingFactor: 0.0,
  },
  hair: {
    shadingToonyFactor: 0.9,
    shadingShiftFactor: -0.02,
    giEqualizationFactor: 0.44,
    rimLift: 0.2,
    rimFresnelPower: 3.4,
    outlineWidthMeters: 0.0026,
    matcapFactor: 0.11,
    angelRingFactor: 0.46,
  },
  cloth: {
    shadingToonyFactor: 0.92,
    shadingShiftFactor: -0.04,
    giEqualizationFactor: 0.4,
    rimLift: 0.2,
    rimFresnelPower: 3.2,
    outlineWidthMeters: 0.0027,
    matcapFactor: 0.0,
    angelRingFactor: 0.0,
  },
  metal: {
    shadingToonyFactor: 0.95,
    shadingShiftFactor: 0.0,
    giEqualizationFactor: 0.44,
    rimLift: 0.38,
    rimFresnelPower: 2.6,
    outlineWidthMeters: 0.002,
    matcapFactor: 0.95,
    angelRingFactor: 0.0,
  },
  shoe_sole: {
    shadingToonyFactor: 0.9,
    shadingShiftFactor: -0.03,
    giEqualizationFactor: 0.5,
    rimLift: 0.26,
    rimFresnelPower: 3.2,
    outlineWidthMeters: 0.002,
    matcapFactor: 0.42,
    angelRingFactor: 0.0,
  },
};

export interface SharedMToonLighting {
  readonly sunDir: { value: THREE.Vector3 };
  readonly rimDir: { value: THREE.Vector3 };
  readonly lightColor: { value: THREE.Color };
  readonly ambientColor: { value: THREE.Color };
  readonly rimColor: { value: THREE.Color };
  readonly zoneBoost: { value: number };
}

const sharedLighting: SharedMToonLighting = {
  sunDir: { value: new THREE.Vector3(0.46, 0.64, 0.62).normalize() },
  rimDir: { value: new THREE.Vector3(-0.55, 0.45, -0.7).normalize() },
  lightColor: { value: new THREE.Color(0xfff7e6) },
  ambientColor: { value: new THREE.Color(0xeef6ff) },
  rimColor: { value: new THREE.Color(0xc8eeff) },
  zoneBoost: { value: 0.0 },
};

export const getSharedMToonLighting = (): SharedMToonLighting => sharedLighting;

export const updateSharedMToonLighting = (
  sunDirection: THREE.Vector3,
  rimDirection: THREE.Vector3,
): void => {
  sharedLighting.sunDir.value.copy(sunDirection).normalize();
  sharedLighting.rimDir.value.copy(rimDirection).normalize();
  sharedLighting.ambientColor.value.setHex(0xd2e4ff);
  sharedLighting.lightColor.value.setHex(0xfff5dc);
};

/**
 * Chromatically shifts a base hex color for vivid anime shadows (no muddy black/grey multiply!).
 */
export const computeChromaticShadeColor = (
  baseHex: number,
  kind: MToonPartKind,
): THREE.Color => {
  if (kind === 'skin' || kind === 'face') {
    // Rich warm peach/coral-rose shadow for vibrant anime skin contrast (never grey!)
    return new THREE.Color(0xda9286);
  }
  const c = new THREE.Color(baseHex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);

  if (kind === 'cloth' && hsl.s < 0.14 && hsl.l > 0.78) {
    // Crisp cool sky-lavender shadow on white fabric (Uma Musume trademark!)
    return new THREE.Color(0x9fb2de);
  }

  // Shift hue ~18 degrees into richer cool-indigo or warm-plum shadow
  const shift = hsl.h > 0.1 && hsl.h < 0.55 ? 0.05 : -0.05;
  const h = (hsl.h + shift + 1) % 1;
  const s = Math.min(0.95, Math.max(0.36, hsl.s * 1.25 + 0.1));
  const l = Math.max(0.16, hsl.l * (kind === 'metal' ? 0.44 : kind === 'hair' ? 0.56 : 0.6));
  return new THREE.Color().setHSL(h, s, l);
};

/**
 * Chromatic outline color — strictly forbids pure #000000 black!
 */
export const computeChromaticOutlineColor = (
  baseHex: number,
  kind: MToonPartKind,
): THREE.Color => {
  if (kind === 'skin' || kind === 'face') {
    // Spec §2.1: Skin outline must be deep warm brown (#6E4238)
    return new THREE.Color(0x6e4238);
  }
  const c = new THREE.Color(baseHex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  if (hsl.s < 0.14 && hsl.l > 0.75) {
    return new THREE.Color(0x4a5578);
  }
  const h = (hsl.h + 0.035) % 1;
  const s = Math.min(0.9, Math.max(0.32, hsl.s * 1.15));
  const l = Math.max(0.12, Math.min(0.26, hsl.l * 0.36));
  return new THREE.Color().setHSL(h, s, l);
};

const MTOON_VERT = /* glsl */ `
  uniform vec3 uFaceCenterLocal;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewNormal;
  varying vec3 vWorldPos;
  varying vec3 vSphereWorldNormal;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewNormal = normalize(normalMatrix * normal);
    vec3 localSphere = normalize(position - uFaceCenterLocal);
    vSphereWorldNormal = normalize(mat3(modelMatrix) * localSphere);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const MTOON_FRAG = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uShadeColor;
  uniform vec3 uRimColor;
  uniform float uShadingToony;
  uniform float uShadingShift;
  uniform float uGiEqualization;
  uniform float uRimLift;
  uniform float uRimFresnelPower;
  uniform vec3 uSunDir;
  uniform vec3 uRimDir;
  uniform vec3 uLightColor;
  uniform vec3 uAmbientColor;
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform sampler2D uMatcap;
  uniform float uHasMatcap;
  uniform float uMatcapFactor;
  uniform float uAngelRingFactor;
  uniform vec3 uAngelRingColor;
  uniform float uFaceNormalMix;
  uniform float uOpacity;
  uniform float uEmissiveBoost;

  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewNormal;
  varying vec3 vWorldPos;
  varying vec3 vSphereWorldNormal;

  void main() {
    vec4 texCol = uHasMap > 0.5 ? texture2D(uMap, vUv) : vec4(1.0);
    vec3 baseCol = uBaseColor * texCol.rgb;
    float alpha = texCol.a * uOpacity;
    if (alpha < 0.05) discard;

    // Chromatic shade tint preserves saturation (never grey/black multiply!)
    vec3 shadeCol = uShadeColor * mix(vec3(1.0), texCol.rgb, uHasMap * 0.65);
    if (uHasMap > 0.5 && uFaceNormalMix > 0.1) {
      // On face atlas, apply warm coral tint gently across lit/shadow boundary while keeping eyes crisp
      float eyeMask = smoothstep(0.32, 0.72, dot(texCol.rgb, vec3(0.333)));
      shadeCol = mix(texCol.rgb * vec3(0.95, 0.88, 0.9), uShadeColor * (texCol.rgb / max(uBaseColor, vec3(0.05))), eyeMask * 0.85);
    }

    vec3 N = normalize(mix(normalize(vWorldNormal), normalize(vSphereWorldNormal), uFaceNormalMix));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 Nv = normalize(vViewNormal);

    // MToon 1.0 shading step + shift + toony feather
    float ndl = dot(N, normalize(uSunDir)) * 0.5 + 0.5;
    float feather = mix(0.28, 0.032, clamp(uShadingToony, 0.0, 1.0));
    float threshold = 0.5 + uShadingShift;
    float litFactor = smoothstep(threshold - feather, threshold + feather, ndl);

    // GI equalization lifts shaded tones cleanly even inside forest tunnels
    vec3 giLift = mix(vec3(1.0), uAmbientColor, 1.0 - uGiEqualization);
    vec3 col = mix(shadeCol, baseCol, litFactor) * mix(uLightColor, vec3(1.0), 0.55) * giLift;

    // Crisp Angel Ring anisotropic hair highlight band across crown (balanced so hair keeps rich color!)
    if (uAngelRingFactor > 0.01) {
      float band1 = exp(-pow((Nv.y - 0.38) * 10.5, 2.0));
      float band2 = exp(-pow((Nv.y - 0.2) * 16.0, 2.0)) * 0.22;
      float strandBreak = 0.65 + 0.35 * sin(vUv.x * 68.0 + Nv.x * 5.0);
      float viewMask = smoothstep(-0.1, 0.62, dot(N, V));
      col += uAngelRingColor * (band1 + band2) * strandBreak * viewMask * uAngelRingFactor * 0.48;
    }

    // MatCap reflection (metal buckles, shoe spikes, subtle hair sheen)
    if (uHasMatcap > 0.5 && uMatcapFactor > 0.01) {
      vec2 mcUv = Nv.xy * 0.495 + 0.5;
      vec3 mc = texture2D(uMatcap, mcUv).rgb;
      col += mc * uMatcapFactor * (0.45 + 0.55 * litFactor);
    }

    // Backlight Fresnel rim separates runner silhouette cleanly from sky, road & tunnel
    float fresnel = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), max(1.0, uRimFresnelPower));
    float backMask = smoothstep(-0.4, 0.75, dot(N, normalize(uRimDir))) * 0.65 + 0.35;
    col += uRimColor * fresnel * backMask * uRimLift;

    col += baseCol * uEmissiveBoost;

    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const OUTLINE_VERT = /* glsl */ `
  uniform float uOutlineWidth;
  void main() {
    vec3 displaced = position + normalize(normal) * uOutlineWidth;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
  }
`;

const OUTLINE_FRAG = /* glsl */ `
  uniform vec3 uOutlineColor;
  uniform float uOpacity;
  void main() {
    gl_FragColor = vec4(uOutlineColor, uOpacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export interface AnimeMToonOptions {
  readonly map?: THREE.Texture | null;
  readonly matcap?: THREE.Texture | null;
  readonly shadeColor?: THREE.Color;
  readonly rimColor?: THREE.Color;
  readonly angelRingColor?: THREE.Color;
  readonly faceNormalMix?: number;
  readonly faceCenterLocal?: THREE.Vector3;
  readonly transparent?: boolean;
  readonly opacity?: number;
  readonly side?: THREE.Side;
  readonly emissiveBoost?: number;
}

export const createAnimeMToonMaterial = (
  baseHex: number,
  kind: MToonPartKind,
  options?: AnimeMToonOptions,
): THREE.ShaderMaterial => {
  const preset = MTOON_PRESETS[kind];
  const baseColor = new THREE.Color(baseHex);
  const shadeColor = options?.shadeColor ?? computeChromaticShadeColor(baseHex, kind);
  const rimColor =
    options?.rimColor ??
    (kind === 'skin' || kind === 'face'
      ? new THREE.Color(0xffe0cc)
      : sharedLighting.rimColor.value.clone());
  const angelRingColor =
    options?.angelRingColor ??
    baseColor.clone().lerp(new THREE.Color(0xffffff), 0.72);

  return new THREE.ShaderMaterial({
    vertexShader: MTOON_VERT,
    fragmentShader: MTOON_FRAG,
    uniforms: {
      uBaseColor: { value: baseColor },
      uShadeColor: { value: shadeColor },
      uRimColor: { value: rimColor },
      uShadingToony: { value: preset.shadingToonyFactor },
      uShadingShift: { value: preset.shadingShiftFactor },
      uGiEqualization: { value: preset.giEqualizationFactor },
      uRimLift: { value: preset.rimLift },
      uRimFresnelPower: { value: preset.rimFresnelPower },
      uSunDir: sharedLighting.sunDir,
      uRimDir: sharedLighting.rimDir,
      uLightColor: sharedLighting.lightColor,
      uAmbientColor: sharedLighting.ambientColor,
      uMap: { value: options?.map ?? null },
      uHasMap: { value: options?.map ? 1.0 : 0.0 },
      uMatcap: { value: options?.matcap ?? null },
      uHasMatcap: { value: options?.matcap ? 1.0 : 0.0 },
      uMatcapFactor: { value: preset.matcapFactor },
      uAngelRingFactor: { value: preset.angelRingFactor },
      uAngelRingColor: { value: angelRingColor },
      uFaceNormalMix: { value: options?.faceNormalMix ?? 0.0 },
      uFaceCenterLocal: { value: options?.faceCenterLocal ?? new THREE.Vector3(0, 0, 0) },
      uOpacity: { value: options?.opacity ?? 1.0 },
      uEmissiveBoost: { value: options?.emissiveBoost ?? 0.0 },
    },
    transparent: options?.transparent ?? false,
    opacity: options?.opacity ?? 1.0,
    side: options?.side ?? THREE.FrontSide,
    depthWrite: !(options?.transparent && (options?.opacity ?? 1) < 0.9),
  });
};

export const addChromaticOutline = (
  mesh: THREE.Mesh,
  baseHex: number,
  kind: MToonPartKind,
  skipIfGhost = false,
  widthScale = 1.0,
): THREE.Mesh | null => {
  if (skipIfGhost) return null;
  const preset = MTOON_PRESETS[kind];
  const mat = new THREE.ShaderMaterial({
    vertexShader: OUTLINE_VERT,
    fragmentShader: OUTLINE_FRAG,
    uniforms: {
      uOutlineWidth: { value: preset.outlineWidthMeters * widthScale },
      uOutlineColor: { value: computeChromaticOutlineColor(baseHex, kind) },
      uOpacity: { value: 1.0 },
    },
    side: THREE.BackSide,
  });
  const outline = new THREE.Mesh(mesh.geometry, mat);
  outline.castShadow = false;
  outline.receiveShadow = false;
  mesh.add(outline);
  return outline;
};

/**
 * Generates crisp anime specular metal MatCap (256x256).
 */
export const createMetalMatCapTexture = (): THREE.CanvasTexture => {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size * 0.38, size * 0.28, 6, size * 0.5, size * 0.5, size * 0.5);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.22, '#f8fafc');
  grad.addColorStop(0.5, '#7dd3fc');
  grad.addColorStop(0.76, '#1e3a5f');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Sharp anime specular crescent highlight
  ctx.fillStyle = 'rgba(255, 255, 240, 0.92)';
  ctx.beginPath();
  ctx.ellipse(size * 0.34, size * 0.25, 42, 18, -0.55, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

/**
 * Generates hair Angel-Ring sheen MatCap (256x256).
 */
export const createHairMatCapTexture = (): THREE.CanvasTexture => {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createLinearGradient(0, size * 0.16, 0, size * 0.44);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.58)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, size * 0.14, size, size * 0.32);

  // Hair strand modulation across ring
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (let x = 0; x < size; x += 14) {
    ctx.fillRect(x, size * 0.14, 3, size * 0.32);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

/**
 * Soft feathered radial contact shadow texture (spec §4.3 — no hard circle edge!).
 */
export const createSoftContactShadowTexture = (): THREE.CanvasTexture => {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.5,
    size * 0.04,
    size * 0.5,
    size * 0.5,
    size * 0.48,
  );
  // Subtle indigo-tinted contact shadow (never dead flat black!)
  grad.addColorStop(0.0, 'rgba(28, 36, 68, 0.72)');
  grad.addColorStop(0.38, 'rgba(34, 46, 82, 0.46)');
  grad.addColorStop(0.72, 'rgba(42, 58, 98, 0.16)');
  grad.addColorStop(1.0, 'rgba(42, 58, 98, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

/**
 * High-resolution 1024x1024 Uma Musume-style anime face & jewel iris atlas.
 * Engineered to match createAnimeHeadGeometry()'s planar front UV projection (u=0.5, v=0.5 = nose bridge center):
 * - Larger, lower-set sparkling almond eyes with deep cool sclera shadow
 * - Multi-stop saturated jewel iris + luminous lower crescent + radial rays + 3 sharp catchlights
 * - Airbrushed warm coral-pink cheek blush + sweet sculpted smile & delicate nose highlight
 */
export const createAnimeFaceAtlas1024 = (eyeHex: number): THREE.CanvasTexture => {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Radiant porcelain-peach anime skin base with subtle crown warmth
  ctx.fillStyle = '#ffe9db';
  ctx.fillRect(0, 0, w, h);

  // Planar front UV center (matches createAnimeHeadGeometry frontal mapping!)
  const cx = w * 0.5;
  const cy = h * 0.5;

  // Soft cheek-to-forehead ambient blush wash
  const faceGlow = ctx.createRadialGradient(cx, cy + 20, 40, cx, cy + 30, 320);
  faceGlow.addColorStop(0, 'rgba(255, 248, 242, 0.65)');
  faceGlow.addColorStop(1, 'rgba(255, 214, 194, 0)');
  ctx.fillStyle = faceGlow;
  ctx.fillRect(0, 0, w, h);

  // Smooth airbrushed Uma Musume cheek blush (ZERO harsh scratch marks!)
  for (const side of [-1, 1]) {
    const bx = cx + side * 124;
    const by = cy + 122;
    const grad = ctx.createRadialGradient(bx, by, 6, bx, by, 72);
    grad.addColorStop(0, 'rgba(255, 118, 146, 0.56)');
    grad.addColorStop(0.55, 'rgba(255, 142, 162, 0.24)');
    grad.addColorStop(1, 'rgba(255, 142, 162, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(bx, by, 72, 34, side * -0.06, 0, Math.PI * 2);
    ctx.fill();
  }

  const eyeCol = new THREE.Color(eyeHex);
  const irisDeep = eyeCol.clone().multiplyScalar(0.24).getStyle();
  const irisMid = eyeCol.clone().lerp(new THREE.Color(0x6366f1), 0.16).getStyle();
  const irisBright = eyeCol.clone().lerp(new THREE.Color(0xffffff), 0.62).getStyle();
  const irisGlowBottom = eyeCol.clone().lerp(new THREE.Color(0xfff1f9), 0.8).getStyle();

  // Large sparkling lower-set Uma Musume eyes
  for (const side of [-1, 1]) {
    const ex = cx + side * 130;
    const ey = cy + 20;

    // Delicate upper eyelid fold crease
    ctx.strokeStyle = 'rgba(132, 74, 68, 0.62)';
    ctx.lineWidth = 4.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(ex, ey - 58, 62, 22, side * -0.08, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Almond sclera with crisp cool lavender upper shadow band
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, ey, 72, 82, side * -0.06, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdfe';
    ctx.fill();
    ctx.clip();

    const scShadow = ctx.createLinearGradient(ex, ey - 84, ex, ey - 10);
    scShadow.addColorStop(0, 'rgba(148, 152, 206, 0.56)');
    scShadow.addColorStop(0.55, 'rgba(176, 182, 226, 0.22)');
    scShadow.addColorStop(1, 'rgba(176, 182, 226, 0)');
    ctx.fillStyle = scShadow;
    ctx.fillRect(ex - 90, ey - 90, 180, 90);

    // Outer deep plum-indigo iris ring
    ctx.fillStyle = '#1f1538';
    ctx.beginPath();
    ctx.ellipse(ex - side * 4, ey + 6, 56, 70, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rich saturated multi-stop jewel iris gradient
    const iGrad = ctx.createLinearGradient(ex, ey - 56, ex, ey + 72);
    iGrad.addColorStop(0.0, irisDeep);
    iGrad.addColorStop(0.42, irisMid);
    iGrad.addColorStop(0.76, irisBright);
    iGrad.addColorStop(1.0, irisGlowBottom);
    ctx.fillStyle = iGrad;
    ctx.beginPath();
    ctx.ellipse(ex - side * 4, ey + 8, 49, 62, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft upper dark iris shadow crescent (creates gorgeous anime depth!)
    ctx.fillStyle = 'rgba(26, 16, 54, 0.58)';
    ctx.beginPath();
    ctx.ellipse(ex - side * 4, ey - 24, 52, 34, 0, 0, Math.PI * 2);
    ctx.fill();

    // Luminous lower jewel crescent glow
    ctx.strokeStyle = irisGlowBottom;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(ex - side * 4, ey + 20, 36, 36, 0, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();

    // Fine radial jewel rays inside iris
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
    ctx.lineWidth = 2.8;
    for (let a = -0.82; a <= 0.82; a += 0.24) {
      ctx.beginPath();
      ctx.moveTo(ex - side * 4 + Math.sin(a) * 16, ey + 10 + Math.cos(a) * 20);
      ctx.lineTo(ex - side * 4 + Math.sin(a) * 44, ey + 10 + Math.cos(a) * 52);
      ctx.stroke();
    }

    // Glossy deep violet pupil + tiny inner sparkle ring
    ctx.fillStyle = '#18102c';
    ctx.beginPath();
    ctx.ellipse(ex - side * 4, ey + 4, 21, 30, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3 iconic Uma Musume catchlights + miniature diamond glint
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex - side * 4 - 18, ey - 26, 19, 23, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex - side * 4 + 22, ey - 10, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(ex - side * 4 + 14, ey + 34, 13, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Thick velvet plum-black upper eyelash arch tapering smoothly at outer wing
    ctx.strokeStyle = '#2a162a';
    ctx.lineWidth = 21;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(ex, ey - 4, 75, 68, side * -0.06, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();

    // Winged double anime eyelash flicks
    ctx.lineWidth = 10.5;
    ctx.beginPath();
    ctx.moveTo(ex + side * 66, ey - 28);
    ctx.lineTo(ex + side * 90, ey - 44);
    ctx.stroke();
    ctx.lineWidth = 6.2;
    ctx.beginPath();
    ctx.moveTo(ex + side * 70, ey - 8);
    ctx.lineTo(ex + side * 88, ey - 16);
    ctx.stroke();

    // Crisp colored soft highlight across the middle of the upper lash
    ctx.strokeStyle = 'rgba(130, 72, 92, 0.48)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(ex, ey - 11, 56, 56, side * -0.06, Math.PI * 1.32, Math.PI * 1.66);
    ctx.stroke();

    // Delicate lower lash corner accent
    ctx.strokeStyle = 'rgba(66, 36, 48, 0.65)';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 14, 58, 66, 0, Math.PI * 0.2, Math.PI * 0.78);
    ctx.stroke();
  }

  // Tiny sculpted anime nose dot + crisp specular blip
  ctx.fillStyle = '#cf8674';
  ctx.beginPath();
  ctx.arc(cx, cy + 126, 5.0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.arc(cx - 2, cy + 116, 3.8, 0, Math.PI * 2);
  ctx.fill();

  // Sweet expressive curved smile nestled gracefully near chin
  ctx.strokeStyle = '#c25264';
  ctx.lineWidth = 7.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 32, cy + 190);
  ctx.quadraticCurveTo(cx, cy + 214, cx + 32, cy + 190);
  ctx.stroke();
  // Soft lower lip blush shine
  ctx.fillStyle = 'rgba(255, 166, 178, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 218, 18, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/**
 * High-resolution 1024x1024 Hair Strand Atlas with rich silky ombre tips + fine vertical strands!
 */
export const createHairStrandAtlas1024 = (hairHex: number): THREE.CanvasTexture => {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rng = createViewRng(hairHex & 0xfffff);

  const base = new THREE.Color(hairHex);
  const rootDark = base.clone().multiplyScalar(0.84).getStyle();
  const mid = base.clone().getStyle();
  const tipTint = base.clone().lerp(new THREE.Color(0xfde6f5), 0.24).getStyle();
  const strandLight = base.clone().lerp(new THREE.Color(0xffffff), 0.34).getStyle();
  const strandDark = base.clone().lerp(new THREE.Color(0x2d1e4a), 0.36).getStyle();

  // Subtle vertical root-to-tip ombre gradient (makes swept ribbon hair locks look lush & painted!)
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, rootDark);
  grad.addColorStop(0.32, mid);
  grad.addColorStop(0.76, mid);
  grad.addColorStop(1.0, tipTint);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine continuous silky vertical hair strand lines (faded near top pole so spheres show zero asterisk!)
  for (let i = 0; i < 620; i++) {
    const x = rng() * w;
    const width = 1.6 + rng() * 6.0;
    ctx.globalAlpha = 0.08 + rng() * 0.16;
    ctx.fillStyle = rng() > 0.44 ? strandLight : strandDark;
    ctx.fillRect(x, 0, width, h);
  }
  ctx.globalAlpha = 1.0;

  // Smooth crown fade at top UV edge prevents UV-pole pinch artifacts on sphere caps
  const poleFade = ctx.createLinearGradient(0, 0, 0, h * 0.22);
  poleFade.addColorStop(0.0, rootDark);
  poleFade.addColorStop(0.45, mid);
  poleFade.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = poleFade;
  ctx.fillRect(0, 0, w, h * 0.22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/**
 * High-resolution 2048x2048 Outfit & Pleat AO Atlas (spec §2.2).
 * Contains painted pleated skirt AO shadows, stitch seams, gold trim, & racing fabric grain.
 */
export const createOutfitAtlas2048 = (
  primaryHex: number,
  accentHex: number,
): THREE.CanvasTexture => {
  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const primary = new THREE.Color(primaryHex);
  const accent = new THREE.Color(accentHex);
  const pDark = computeChromaticShadeColor(primaryHex, 'cloth').getStyle();
  const pBase = primary.getStyle();
  const pLight = primary.clone().lerp(new THREE.Color(0xffffff), 0.24).getStyle();

  // Base cloth fabric fill
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, pLight);
  bg.addColorStop(0.55, pBase);
  bg.addColorStop(1, pDark);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Pleat / fold AO vertical shading stripes (reads sharply on skirts and tailored jackets)
  const pleats = 16;
  const pw = size / pleats;
  for (let i = 0; i < pleats; i++) {
    const x = i * pw;
    const pGrad = ctx.createLinearGradient(x, 0, x + pw, 0);
    pGrad.addColorStop(0.0, 'rgba(26, 32, 66, 0.28)');
    pGrad.addColorStop(0.16, 'rgba(255, 255, 255, 0.14)');
    pGrad.addColorStop(0.55, 'rgba(255, 255, 255, 0.0)');
    pGrad.addColorStop(0.88, 'rgba(26, 32, 66, 0.24)');
    pGrad.addColorStop(1.0, 'rgba(26, 32, 66, 0.34)');
    ctx.fillStyle = pGrad;
    ctx.fillRect(x, 0, pw, size);
  }

  // Subtle woven diagonal twill textile micro-texture
  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 2;
  for (let d = -size; d < size * 2; d += 24) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.lineTo(d + size * 0.4, size);
    ctx.stroke();
  }

  // Crisp racing double hem band + white ruffle border at bottom UV
  ctx.fillStyle = '#fffdff';
  ctx.fillRect(0, size * 0.85, size, size * 0.15);
  ctx.fillStyle = computeChromaticShadeColor(0xffffff, 'cloth').getStyle();
  for (let i = 0; i < pleats; i++) {
    ctx.fillRect(i * pw, size * 0.85, pw * 0.14, size * 0.15);
  }

  // Gold embroidered double pinstripe & accent piping
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(0, size * 0.77, size, 18);
  ctx.fillRect(0, size * 0.81, size, 10);
  ctx.fillStyle = accent.getStyle();
  ctx.fillRect(0, size * 0.72, size, 28);

  // Dashed tailoring stitch lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.865);
  ctx.lineTo(size, size * 0.865);
  ctx.moveTo(0, size * 0.71);
  ctx.lineTo(size, size * 0.71);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle upper waist fold AO
  const waistAO = ctx.createLinearGradient(0, 0, 0, size * 0.22);
  waistAO.addColorStop(0, 'rgba(28, 34, 68, 0.34)');
  waistAO.addColorStop(1, 'rgba(28, 34, 68, 0)');
  ctx.fillStyle = waistAO;
  ctx.fillRect(0, 0, size, size * 0.22);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/**
 * High-resolution 1024x1024 running shoe outsole & spike detail atlas (spec §1.2 & §2.2).
 */
export const createShoeOutsoleAtlas1024 = (accentHex: number): THREE.CanvasTexture => {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Vivid contrasting outsole base (pops when kicking up in 3rd-person view!)
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, size, size);

  const accent = new THREE.Color(accentHex).getStyle();
  ctx.fillStyle = accent;
  ctx.fillRect(48, 48, size - 96, size * 0.56);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(88, size * 0.62, size - 176, size * 0.3);

  // Diagonal chevron traction tread grooves
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 18;
  for (let y = 90; y < size * 0.6; y += 72) {
    ctx.beginPath();
    ctx.moveTo(80, y + 40);
    ctx.lineTo(size * 0.5, y);
    ctx.lineTo(size - 80, y + 40);
    ctx.stroke();
  }

  // Metallic glint spike plates (4 forefoot + 2 heel studs)
  const spikes: readonly [number, number][] = [
    [size * 0.28, size * 0.16],
    [size * 0.72, size * 0.16],
    [size * 0.24, size * 0.36],
    [size * 0.76, size * 0.36],
    [size * 0.5, size * 0.25],
    [size * 0.36, size * 0.52],
    [size * 0.64, size * 0.52],
  ];
  for (const [sx, sy] of spikes) {
    const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 44);
    sg.addColorStop(0, '#ffffff');
    sg.addColorStop(0.45, '#fde047');
    sg.addColorStop(0.8, '#475569');
    sg.addColorStop(1, '#1e293b');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, 44, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/**
 * Crisp 512x512 racing bib texture with border, number, and corner stitch marks.
 */
export const createCrispBibTexture = (
  bibNumber: number,
  accentHex: number,
  primaryHex: number,
): THREE.CanvasTexture => {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#fffdf7';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = `#${primaryHex.toString(16).padStart(6, '0')}`;
  ctx.lineWidth = 28;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  ctx.fillStyle = `#${accentHex.toString(16).padStart(6, '0')}`;
  ctx.fillRect(32, 32, size - 64, 72);

  // Corner safety pins
  ctx.fillStyle = '#94a3b8';
  for (const [px, py] of [
    [52, 52],
    [size - 52, 52],
    [52, size - 52],
    [size - 52, size - 52],
  ] as const) {
    ctx.beginPath();
    ctx.arc(px, py, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#1e293b';
  ctx.font = 'italic 900 250px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(bibNumber).padStart(2, '0'), size * 0.5, size * 0.62);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/**
 * Classifies a real VRM material name to apply exact MToon 1.0 presets (spec §2.1).
 */
const classifyVrmMaterial = (name: string): MToonPartKind => {
  const n = name.toLowerCase();
  if (n.includes('face') || n.includes('eye') || n.includes('mouth') || n.includes('brow')) {
    return 'face';
  }
  if (n.includes('skin') || n.includes('body')) return 'skin';
  if (n.includes('hair')) return 'hair';
  if (n.includes('metal') || n.includes('buckle') || n.includes('gold') || n.includes('spike')) {
    return 'metal';
  }
  return 'cloth';
};

/**
 * Applies docs/04-visual-animation-spec.md §2.1 MToon 1.0 tuning to any loaded @pixiv/three-vrm VRM.
 * Removes black outlines, applies chromatic shade colors, MatCaps, GI equalization, and Angel Ring.
 */
export const tuneLoadedVrmMToon = (
  vrm: VRM,
  hairMatcap: THREE.Texture,
  metalMatcap: THREE.Texture,
): number => {
  let tunedCount = 0;
  vrm.scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!(mat instanceof MToonMaterial)) continue;
      const kind = classifyVrmMaterial(mat.name || obj.name);
      const preset = MTOON_PRESETS[kind];

      mat.shadingToonyFactor = preset.shadingToonyFactor;
      mat.shadingShiftFactor = preset.shadingShiftFactor;
      mat.giEqualizationFactor = preset.giEqualizationFactor;
      mat.rimLightingMixFactor = preset.rimLift;
      mat.parametricRimLiftFactor = preset.rimLift;
      mat.parametricRimFresnelPowerFactor = preset.rimFresnelPower;
      mat.parametricRimColorFactor.copy(
        kind === 'skin' || kind === 'face'
          ? new THREE.Color(0xffe0cc)
          : new THREE.Color(0xc8eeff),
      );

      const baseHex = mat.color ? mat.color.getHex() : 0xffffff;
      mat.shadeColorFactor.copy(computeChromaticShadeColor(baseHex, kind));
      mat.outlineWidthMode = 'worldCoordinates';
      mat.outlineWidthFactor = preset.outlineWidthMeters;
      mat.outlineColorFactor.copy(computeChromaticOutlineColor(baseHex, kind));

      if (kind === 'hair') {
        mat.matcapTexture = hairMatcap;
        mat.matcapFactor.set(0.65, 0.65, 0.65);
      } else if (kind === 'metal') {
        mat.matcapTexture = metalMatcap;
        mat.matcapFactor.set(0.9, 0.9, 0.9);
      }
      mat.needsUpdate = true;
      tunedCount += 1;
    }
  });
  return tunedCount;
};
