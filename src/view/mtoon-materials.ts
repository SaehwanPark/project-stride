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
    shadingToonyFactor: 0.75,
    shadingShiftFactor: -0.05,
    giEqualizationFactor: 0.72,
    rimLift: 0.14,
    rimFresnelPower: 4.5,
    outlineWidthMeters: 0.0014,
    matcapFactor: 0.0,
    angelRingFactor: 0.0,
  },
  face: {
    shadingToonyFactor: 0.72,
    shadingShiftFactor: -0.08,
    giEqualizationFactor: 0.78,
    rimLift: 0.12,
    rimFresnelPower: 4.5,
    outlineWidthMeters: 0.001,
    matcapFactor: 0.0,
    angelRingFactor: 0.0,
  },
  hair: {
    shadingToonyFactor: 0.88,
    shadingShiftFactor: 0.0,
    giEqualizationFactor: 0.68,
    rimLift: 0.22,
    rimFresnelPower: 3.4,
    outlineWidthMeters: 0.0022,
    matcapFactor: 0.18,
    angelRingFactor: 0.72,
  },
  cloth: {
    shadingToonyFactor: 0.9,
    shadingShiftFactor: -0.03,
    giEqualizationFactor: 0.66,
    rimLift: 0.22,
    rimFresnelPower: 3.2,
    outlineWidthMeters: 0.0024,
    matcapFactor: 0.0,
    angelRingFactor: 0.0,
  },
  metal: {
    shadingToonyFactor: 0.93,
    shadingShiftFactor: 0.0,
    giEqualizationFactor: 0.62,
    rimLift: 0.25,
    rimFresnelPower: 2.8,
    outlineWidthMeters: 0.0017,
    matcapFactor: 0.85,
    angelRingFactor: 0.0,
  },
  shoe_sole: {
    shadingToonyFactor: 0.88,
    shadingShiftFactor: -0.02,
    giEqualizationFactor: 0.65,
    rimLift: 0.18,
    rimFresnelPower: 3.5,
    outlineWidthMeters: 0.0018,
    matcapFactor: 0.35,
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
};

/**
 * Chromatically shifts a base hex color for vivid anime shadows (no muddy black/grey multiply!).
 */
export const computeChromaticShadeColor = (
  baseHex: number,
  kind: MToonPartKind,
): THREE.Color => {
  if (kind === 'skin' || kind === 'face') {
    // Spec §2.1: Warm peach/coral shadow (#DFA092 family) instead of muddy grey!
    return new THREE.Color(0xdfa092);
  }
  const c = new THREE.Color(baseHex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);

  if (kind === 'cloth' && hsl.s < 0.14 && hsl.l > 0.78) {
    // Spec §2.1: White fabric shadow uses cool sky/lavender (#B6C5E2)
    return new THREE.Color(0xb6c5e2);
  }

  // Shift hue by 15 degrees (0.042 in [0,1]) toward cooler indigo/purple or warmer amber-rose
  const shift = hsl.h > 0.1 && hsl.h < 0.55 ? 0.042 : -0.042;
  const h = (hsl.h + shift + 1) % 1;
  const s = Math.min(0.95, Math.max(0.28, hsl.s * 1.18 + 0.06));
  const l = Math.max(0.18, hsl.l * (kind === 'metal' ? 0.52 : 0.68));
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

    // Crisp Angel Ring anisotropic hair highlight band across crown
    if (uAngelRingFactor > 0.01) {
      float band = exp(-pow((Nv.y - 0.34) * 7.8, 2.0));
      float strandBreak = 0.72 + 0.28 * sin(vUv.x * 58.0 + Nv.x * 6.0);
      float viewMask = smoothstep(-0.15, 0.65, dot(N, V));
      col += uAngelRingColor * band * strandBreak * viewMask * uAngelRingFactor * 0.58;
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
 * High-resolution 1024x1024 anime face & iris atlas (spec §2.2).
 * Eyes are crisp layered anime irises with glowing lower crescent + 3 catchlights.
 * Dynamic expressions/blink/mouth sit as separate 3D overlays so zero texture uploads occur per frame.
 */
export const createAnimeFaceAtlas1024 = (eyeHex: number): THREE.CanvasTexture => {
  const w = 1024;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm radiant peach anime skin base
  ctx.fillStyle = '#ffe8d8';
  ctx.fillRect(0, 0, w, h);

  // Sphere UV mapping: u=0.5 faces +Z forward when sphere is rotated -PI/2 around Y
  const cx = w * 0.5;
  const cy = h * 0.5;

  // Soft forehead ambient warmth
  const fhGrad = ctx.createRadialGradient(cx, cy - 150, 20, cx, cy - 120, 280);
  fhGrad.addColorStop(0, 'rgba(255, 246, 236, 0.55)');
  fhGrad.addColorStop(1, 'rgba(255, 224, 204, 0)');
  ctx.fillStyle = fhGrad;
  ctx.fillRect(0, 0, w, h);

  // Delicate anime cheek blush with soft oblique lines
  for (const side of [-1, 1]) {
    const bx = cx + side * 78;
    const by = cy + 68;
    const grad = ctx.createRadialGradient(bx, by, 4, bx, by, 38);
    grad.addColorStop(0, 'rgba(255, 118, 138, 0.42)');
    grad.addColorStop(1, 'rgba(255, 118, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(bx, by, 38, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle anime blush diagonal strokes
    ctx.strokeStyle = 'rgba(255, 108, 132, 0.34)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.moveTo(bx + k * 9 - 3, by + 5);
      ctx.lineTo(bx + k * 9 + 3, by - 5);
      ctx.stroke();
    }
  }

  const eyeCol = new THREE.Color(eyeHex);
  const irisTop = eyeCol.clone().multiplyScalar(0.32).getStyle();
  const irisMid = eyeCol.clone().getStyle();
  const irisLowGlow = eyeCol.clone().lerp(new THREE.Color(0xffffff), 0.68).getStyle();

  // Large sparkling Uma Musume style anime eyes
  for (const side of [-1, 1]) {
    const ex = cx + side * 72;
    const ey = cy + 6;

    // Soft eyelid crease above sclera
    ctx.strokeStyle = 'rgba(138, 86, 72, 0.55)';
    ctx.lineWidth = 4.0;
    ctx.beginPath();
    ctx.ellipse(ex, ey - 42, 38, 16, side * -0.06, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Sclera with cool upper ambient shadow band
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(ex, ey, 46, 62, side * -0.04, 0, Math.PI * 2);
    ctx.fillStyle = '#fffdfd';
    ctx.fill();
    ctx.clip();

    const scShadow = ctx.createLinearGradient(ex, ey - 62, ex, ey - 14);
    scShadow.addColorStop(0, 'rgba(182, 192, 224, 0.52)');
    scShadow.addColorStop(1, 'rgba(182, 192, 224, 0)');
    ctx.fillStyle = scShadow;
    ctx.fillRect(ex - 54, ey - 68, 108, 60);

    // Outer deep iris rim
    ctx.fillStyle = '#251a3d';
    ctx.beginPath();
    ctx.ellipse(ex, ey + 6, 35, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Layered multi-stop iris gradient
    const iGrad = ctx.createLinearGradient(ex, ey - 38, ex, ey + 48);
    iGrad.addColorStop(0.0, irisTop);
    iGrad.addColorStop(0.48, irisMid);
    iGrad.addColorStop(0.84, irisLowGlow);
    iGrad.addColorStop(1.0, '#ffffff');
    ctx.fillStyle = iGrad;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 8, 30, 42, 0, 0, Math.PI * 2);
    ctx.fill();

    // Luminous lower crescent glow (classic Uma Musume jewel eye)
    ctx.strokeStyle = irisLowGlow;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 15, 22, 26, 0, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();

    // Sharp vertical radial iris texture lines
    ctx.strokeStyle = 'rgba(255,255,255,0.26)';
    ctx.lineWidth = 2.2;
    for (let a = -0.7; a <= 0.7; a += 0.28) {
      ctx.beginPath();
      ctx.moveTo(ex + Math.sin(a) * 11, ey + 8 + Math.cos(a) * 14);
      ctx.lineTo(ex + Math.sin(a) * 27, ey + 8 + Math.cos(a) * 36);
      ctx.stroke();
    }

    // Deep glossy pupil
    ctx.fillStyle = '#1b1330';
    ctx.beginPath();
    ctx.ellipse(ex, ey + 2, 14.5, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3 crisp anime catchlights (spec §1.1!)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(ex - 12, ey - 18, 12.5, 15.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 14, ey - 8, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + 11, ey + 23, 6.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Thick layered upper eyelash arch in dark chromatic plum-brown
    ctx.strokeStyle = '#2d1c2e';
    ctx.lineWidth = 14.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(ex, ey - 4, 48, 48, side * -0.04, Math.PI * 1.07, Math.PI * 1.93);
    ctx.stroke();

    // Winged outer lash flick
    ctx.lineWidth = 7.5;
    ctx.beginPath();
    ctx.moveTo(ex + side * 44, ey - 20);
    ctx.lineTo(ex + side * 60, ey - 34);
    ctx.stroke();

    // Secondary delicate lash accent
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(ex + side * 46, ey - 8);
    ctx.lineTo(ex + side * 58, ey - 14);
    ctx.stroke();

    // Subtle lower eyelash rim
    ctx.strokeStyle = 'rgba(78, 46, 56, 0.55)';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 11, 35, 46, 0, Math.PI * 0.24, Math.PI * 0.76);
    ctx.stroke();
  }

  // Tiny sculpted anime nose dot + delicate specular highlight
  ctx.fillStyle = '#cf8c7a';
  ctx.beginPath();
  ctx.arc(cx, cy + 72, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.arc(cx - 2, cy + 65, 2.4, 0, Math.PI * 2);
  ctx.fill();

  // Cheerful expressive anime mouth line baked subtly below nose (accented by 3D expression overlay)
  ctx.strokeStyle = '#c45b68';
  ctx.lineWidth = 5.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 26, cy + 106);
  ctx.quadraticCurveTo(cx, cy + 122, cx + 26, cy + 106);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/**
 * High-resolution 1024x1024 Hair Strand Atlas (spec §2.2 — zero flat gradients!).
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
  const mid = base.clone().getStyle();
  const strandLight = base.clone().lerp(new THREE.Color(0xffffff), 0.24).getStyle();
  const strandDark = base.clone().multiplyScalar(0.84).getStyle();

  // Seamless uniform base along Y so multi-segment hair/tail chains NEVER show repeating horizontal bands!
  ctx.fillStyle = mid;
  ctx.fillRect(0, 0, w, h);

  // Fine continuous vertical hair strands
  for (let i = 0; i < 420; i++) {
    const x = rng() * w;
    const width = 1.8 + rng() * 5.2;
    ctx.globalAlpha = 0.08 + rng() * 0.14;
    ctx.fillStyle = rng() > 0.48 ? strandLight : strandDark;
    ctx.fillRect(x, 0, width, h);
  }
  ctx.globalAlpha = 1.0;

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
