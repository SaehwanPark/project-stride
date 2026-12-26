import { canopy, coastalMarkers, seaStacks } from './coast-course';
import { addSupports, serviceRoad } from './course-supports';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MAIN_BRANCH_ID } from '@shared/branded';
import type { PropKind, SurfaceType } from '@shared/index';
import {
  sampleTrackAtNormalizedT,
  type CompiledTrack,
  type SplineSample,
} from '@sim/track-math';
import { createAnimeToonMaterial, createViewRng } from './toon-utils';
import { createFoliageCardAssets, type FoliageCardAssets } from './foliage-cards';

type StadiumPropKind = PropKind | 'scoreboard' | 'light_tower' | 'distance_pole';

const configureCanvasTex = (canvas: HTMLCanvasElement, repeatY = true): THREE.CanvasTexture => {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatY ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

/** Smooth linear anime foliage shader: sunlit crown crests -> rich cool shadow undersides! */
const FOLIAGE_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vLocalPos;
  varying vec3 vWorldPos;
  void main() {
    vLocalPos = position;
    vNormal = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FOLIAGE_FRAG = /* glsl */ `
  uniform vec3 uLitColor;
  uniform vec3 uMidColor;
  uniform vec3 uShadeColor;
  uniform vec3 uSunDir;
  varying vec3 vNormal;
  varying vec3 vLocalPos;
  varying vec3 vWorldPos;

  vec3 toLin(vec3 srgb) {
    return pow(max(srgb, vec3(0.0)), vec3(2.2));
  }

  void main() {
    // Transfer smooth spherical crown normal outward from center for painterly Ghibli/Cygames volume!
    vec3 sphereN = normalize(vLocalPos + vec3(0.0, 0.25, 0.0));
    vec3 N = normalize(mix(normalize(vNormal), sphereN, 0.78));
    vec3 L = normalize(uSunDir);
    vec3 V = normalize(cameraPosition - vWorldPos);

    float ndl = dot(N, L) * 0.5 + 0.5;
    float crownTop = smoothstep(-0.65, 0.85, sphereN.y);
    float lightBand = ndl * 0.62 + crownTop * 0.38;

    // Subtle painterly leaf-cluster breakup pattern
    float dapple = sin(vWorldPos.x * 1.45) * cos(vWorldPos.z * 1.35) * 0.06;
    float v = lightBand + dapple;

    vec3 col = mix(uShadeColor, uMidColor, smoothstep(0.32, 0.52, v));
    col = mix(col, uLitColor, smoothstep(0.58, 0.78, v));

    // Soft sunlit backlit edge glow on foliage silhouette
    float rim = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), 3.0) * smoothstep(0.2, 0.9, crownTop);
    col += uLitColor * rim * 0.22;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const createFoliageMaterial = (
  litHex: number,
  midHex: number,
  shadeHex: number,
): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({
    vertexShader: FOLIAGE_VERT,
    fragmentShader: FOLIAGE_FRAG,
    uniforms: {
      uLitColor: { value: new THREE.Color(litHex) },
      uMidColor: { value: new THREE.Color(midHex) },
      uShadeColor: { value: new THREE.Color(shadeHex) },
      uSunDir: { value: new THREE.Vector3(0.48, 0.68, -0.55).normalize() },
    },
  });

/** Draws shared crisp beveled racing curbs and edge lines on surface textures. */
const drawCurbsAndLines = (
  ctx: CanvasRenderingContext2D,
  size: number,
  curbA: string,
  curbB: string,
  centerLine = true,
): void => {
  const curbW = Math.round(size * 0.056);
  const segH = Math.round(size * 0.125);
  for (let y = 0; y < size; y += segH) {
    ctx.fillStyle = (y / segH) % 2 === 0 ? curbA : curbB;
    ctx.fillRect(0, y, curbW, segH);
    ctx.fillRect(size - curbW, y, curbW, segH);
  }
  // Subtle AO groove between curb and running lane
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fillRect(curbW, 0, 5, size);
  ctx.fillRect(size - curbW - 5, 0, 5, size);

  // Crisp inner white border line separating curb from running lane
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillRect(curbW + 5, 0, Math.round(size * 0.015), size);
  ctx.fillRect(size - curbW - 5 - Math.round(size * 0.015), 0, Math.round(size * 0.015), size);

  if (centerLine) {
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    const dashW = Math.round(size * 0.014);
    for (let y = 32; y < size; y += 256) {
      ctx.fillRect(size * 0.5 - dashW * 0.5, y, dashW, 112);
    }
  }
};

/** 1024x1024 crisp sunlit racing surface atlases (Uma Musume vibrant color palette!). */
const createSurfaceTextures = (): Record<SurfaceType, THREE.CanvasTexture> => {
  const size = 1024;
  const rng = createViewRng(1337);

  // 1. Asphalt (crisp sunlit coastal Grand Prix blue-slate tarmac with lane grooves!)
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = size;
  asphaltCanvas.height = size;
  const aCtx = asphaltCanvas.getContext('2d')!;
  aCtx.fillStyle = '#334155';
  aCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 24000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = 42 + Math.floor(rng() * 28);
    aCtx.fillStyle = `rgb(${v},${v + 11},${v + 24})`;
    aCtx.fillRect(x, y, 2, 2);
  }
  // Distinct subtle racing lane optical-flow wear tracks
  aCtx.fillStyle = 'rgba(255,255,255,0.045)';
  aCtx.fillRect(size * 0.18, 0, 120, size);
  aCtx.fillRect(size * 0.7, 0, 120, size);
  aCtx.fillStyle = 'rgba(15,23,42,0.16)';
  aCtx.fillRect(size * 0.44, 0, 120, size);
  drawCurbsAndLines(aCtx, size, '#ef4444', '#fffdf8', true);

  // 2. Turf (Uma Musume signature rich vibrant emerald-jade mowed stripes + blade grain!)
  const turfCanvas = document.createElement('canvas');
  turfCanvas.width = size;
  turfCanvas.height = size;
  const tCtx = turfCanvas.getContext('2d')!;
  const stripeH = 128;
  for (let y = 0; y < size; y += stripeH) {
    tCtx.fillStyle = (y / stripeH) % 2 === 0 ? '#1e9644' : '#2eb854';
    tCtx.fillRect(0, y, size, stripeH);
  }
  for (let i = 0; i < 16000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    tCtx.fillStyle = rng() > 0.45 ? 'rgba(198,255,156,0.22)' : 'rgba(12,68,30,0.2)';
    tCtx.fillRect(x, y, 2.5, 11);
  }
  drawCurbsAndLines(tCtx, size, '#ffffff', '#16a34a', false);

  // 3. Dirt (warm golden-ochre groomed track with linear harrow rakes!)
  const dirtCanvas = document.createElement('canvas');
  dirtCanvas.width = size;
  dirtCanvas.height = size;
  const dCtx = dirtCanvas.getContext('2d')!;
  dCtx.fillStyle = '#c98842';
  dCtx.fillRect(0, 0, size, size);
  for (let x = 0; x < size; x += 14) {
    dCtx.fillStyle = (x / 14) % 2 === 0 ? 'rgba(248,214,158,0.12)' : 'rgba(112,62,22,0.12)';
    dCtx.fillRect(x, 0, 7, size);
  }
  for (let i = 0; i < 20000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    dCtx.fillStyle = rng() > 0.48 ? 'rgba(255,226,176,0.24)' : 'rgba(104,54,20,0.22)';
    dCtx.fillRect(x, y, 2.2, 3.2);
  }
  drawCurbsAndLines(dCtx, size, '#ea580c', '#fef3c7', false);

  // 4. Shallow water (crystal luminous turquoise riverbed + organic caustic ripple network!)
  const waterCanvas = document.createElement('canvas');
  waterCanvas.width = size;
  waterCanvas.height = size;
  const wCtx = waterCanvas.getContext('2d')!;
  const imgData = wCtx.createImageData(size, size);
  const px = imgData.data;
  for (let y = 0; y < size; y++) {
    const ny = (y / size) * Math.PI * 2;
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * Math.PI * 2;
      const w1 = Math.sin(nx * 4.0 + Math.sin(ny * 3.0) * 1.4);
      const w2 = Math.sin(ny * 5.0 - Math.cos(nx * 4.0) * 1.2);
      const w3 = Math.sin(nx * 3.0 + ny * 3.0 + Math.sin(nx * 5.0 - ny * 2.0));
      const ridge = 1.0 - Math.abs(w1 + w2 + w3) / 3.0;
      const caustic = Math.pow(Math.max(0, ridge), 6.0);
      const bedNoise = 0.5 + 0.5 * Math.sin(nx * 8.0 + w2) * Math.cos(ny * 7.0 + w1);
      const idx = (y * size + x) * 4;
      px[idx] = Math.min(255, Math.round(14 + bedNoise * 16 + caustic * 215));
      px[idx + 1] = Math.min(255, Math.round(146 + bedNoise * 26 + caustic * 104));
      px[idx + 2] = Math.min(255, Math.round(192 + bedNoise * 22 + caustic * 62));
      px[idx + 3] = 255;
    }
  }
  wCtx.putImageData(imgData, 0, 0);
  drawCurbsAndLines(wCtx, size, '#e0f2fe', '#0284c7', false);

  // 5. Shrine stone stairs (rich carved warm granite flagstones + moss joints + vermilion curb!)
  const stairCanvas = document.createElement('canvas');
  stairCanvas.width = size;
  stairCanvas.height = size;
  const sCtx = stairCanvas.getContext('2d')!;
  const stepH = 64;
  for (let y = 0; y < size; y += stepH) {
    sCtx.fillStyle = (y / stepH) % 2 === 0 ? '#cfc0a6' : '#c2b296';
    sCtx.fillRect(0, y, size, stepH);
    // Crisp dark riser shadow
    sCtx.fillStyle = 'rgba(58,44,32,0.52)';
    sCtx.fillRect(0, y, size, 10);
    // Sunlit bevel edge
    sCtx.fillStyle = 'rgba(255,248,232,0.64)';
    sCtx.fillRect(0, y + 10, size, 6);
    // Vertical stone joints + subtle lichen moss specks
    for (let x = ((y / stepH) % 2) * 64; x < size; x += 128) {
      sCtx.fillStyle = 'rgba(66,52,38,0.34)';
      sCtx.fillRect(x, y, 4, stepH);
      if (rng() > 0.6) {
        sCtx.fillStyle = 'rgba(74,124,62,0.28)';
        sCtx.fillRect(x - 10, y + 2, 24, 9);
      }
    }
  }
  drawCurbsAndLines(sCtx, size, '#dc2626', '#fef3c7', false);

  return {
    asphalt: configureCanvasTex(asphaltCanvas),
    turf: configureCanvasTex(turfCanvas),
    dirt: configureCanvasTex(dirtCanvas),
    shallow_water: configureCanvasTex(waterCanvas),
    stairs: configureCanvasTex(stairCanvas),
  };
};

const createCheckeredLineTexture = (): THREE.CanvasTexture => {
  const w = 512;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const cell = 32;
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      ctx.fillStyle = (x / cell + y / cell) % 2 === 0 ? '#ffffff' : '#0f172a';
      ctx.fillRect(x, y, cell, cell);
    }
  }
  return configureCanvasTex(canvas, false);
};

const createStartBannerTexture = (): THREE.CanvasTexture => {
  const w = 1024;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#02468a');
  grad.addColorStop(0.5, '#0284c7');
  grad.addColorStop(1, '#02468a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const sq = 16;
  for (let side = 0; side < 2; side++) {
    const startX = side === 0 ? 0 : w - sq * 4;
    for (let r = 0; r < h / sq; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
        ctx.fillRect(startX + c * sq, r * sq, sq, sq);
      }
    }
  }

  ctx.fillStyle = '#facc15';
  ctx.fillRect(64, 8, w - 128, 7);
  ctx.fillRect(64, h - 15, w - 128, 7);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 54px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PROJECT STRIDE  ·  GRAND PRIX', w * 0.5, h * 0.52);

  return configureCanvasTex(canvas, false);
};

const createGrandstandBannerTexture = (label: string, bgHex: string, accentHex: string): THREE.CanvasTexture => {
  const w = 1024;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, w, h);

  // Diagonal racing stripes on edges
  ctx.fillStyle = accentHex;
  for (let s = 0; s < 3; s++) {
    ctx.beginPath();
    ctx.moveTo(s * 54, 0);
    ctx.lineTo(s * 54 + 30, 0);
    ctx.lineTo(s * 54 + 78, h);
    ctx.lineTo(s * 54 + 48, h);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillRect(0, h - 18, w, 18);
  ctx.fillRect(0, 0, w, 12);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 72px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w * 0.54, h * 0.52);

  return configureCanvasTex(canvas, false);
};

const createJumbotronTexture = (totalLenMeters: number): THREE.CanvasTexture => {
  const w = 1024;
  const h = 448;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#041226');
  bg.addColorStop(0.5, '#072247');
  bg.addColorStop(1, '#041226');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Crisp LED broadcast scanlines
  ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
  for (let y = 0; y < h; y += 8) {
    ctx.fillRect(0, y, w, 3);
  }

  // Cyan outer frame & racing header strip
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 14;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(28, 28, w - 56, 86);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(28, 108, w - 56, 10);

  // Checkered racing badge
  const sq = 16;
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
      ctx.fillRect(42 + c * sq, 32 + r * sq, sq, sq);
      ctx.fillRect(w - 42 - 4 * sq + c * sq, 32 + r * sq, sq, sq);
    }
  }

  ctx.fillStyle = '#ffffff';
  ctx.font = 'italic 900 46px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PROJECT STRIDE  ·  GRAND PRIX', w * 0.5, 70);

  ctx.fillStyle = '#e0f2fe';
  ctx.font = '800 42px system-ui, -apple-system, sans-serif';
  ctx.fillText('COASTAL SHRINE CUP', w * 0.5, 194);

  ctx.fillStyle = '#facc15';
  ctx.font = 'italic 900 76px system-ui, -apple-system, sans-serif';
  ctx.fillText(`LIVE  ·  ${Math.round(totalLenMeters).toLocaleString('en-US')}m`, w * 0.5, 294);

  // Surface indicator bar matching the course rhythm
  const bands = ['#334155', '#22c55e', '#d97706', '#334155', '#06b6d4', '#cbd5e1', '#334155'];
  const bw = (w - 140) / bands.length;
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(70 + i * bw, 368, bw - 6, 26);
  });

  return configureCanvasTex(canvas, false);
};

const createDistanceDiscTexture = (digit: string): THREE.CanvasTexture => {
  const discCanvas = document.createElement('canvas');
  discCanvas.width = 128;
  discCanvas.height = 128;
  const dCtx = discCanvas.getContext('2d')!;
  dCtx.fillStyle = '#ffffff';
  dCtx.beginPath();
  dCtx.arc(64, 64, 58, 0, Math.PI * 2);
  dCtx.fill();
  dCtx.strokeStyle = '#ef4444';
  dCtx.lineWidth = 10;
  dCtx.stroke();
  dCtx.fillStyle = '#0f172a';
  dCtx.font = '900 44px system-ui, sans-serif';
  dCtx.textAlign = 'center';
  dCtx.textBaseline = 'middle';
  dCtx.fillText(digit, 64, 66);
  return configureCanvasTex(discCanvas, false);
};

const createGraphicFlagTexture = (baseHex: string, stripeHex: string, badge: string): THREE.CanvasTexture => {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = stripeHex;
  ctx.fillRect(0, h * 0.66, w, h * 0.18);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, h * 0.16, w, h * 0.1);
  // Crisp racing diamond crest
  ctx.beginPath();
  ctx.moveTo(w * 0.36, h * 0.48);
  ctx.lineTo(w * 0.48, h * 0.24);
  ctx.lineTo(w * 0.6, h * 0.48);
  ctx.lineTo(w * 0.48, h * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = baseHex;
  ctx.font = '900 32px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(badge, w * 0.48, h * 0.49);
  return configureCanvasTex(canvas, false);
};

const buildSurfaceSubRibbon = (
  samples: readonly SplineSample[],
  material: THREE.Material,
  uvRepeatPerMeter = 0.085,
  yOffset = 0.01,
  taperEndsMeters = 0,
  totalLength = 0,
): THREE.Mesh => {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i]!;
    const hw = (s.width as number) * 0.5;
    let localY = yOffset;
    if (taperEndsMeters > 0 && totalLength > 0) {
      const distStart = s.s as number;
      const distEnd = totalLength - (s.s as number);
      const edgeFade = THREE.MathUtils.smoothstep(Math.min(distStart, distEnd), 11, taperEndsMeters);
      // Taper branch endpoints smoothly flush underneath the main deck (-0.015m -> yOffset)
      localY = -0.015 + (yOffset + 0.015) * edgeFade;
    }
    positions.push(
      s.position.x - s.right.x * hw,
      s.position.y - s.right.y * hw + localY,
      s.position.z - s.right.z * hw,
      s.position.x + s.right.x * hw,
      s.position.y + s.right.y * hw + localY,
      s.position.z + s.right.z * hw,
    );
    const v = (s.s as number) * uvRepeatPerMeter;
    uvs.push(0, v, 1, v);
    if (i < samples.length - 1) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, material);
  mesh.receiveShadow = true;
  return mesh;
};

const buildTexturedTrackRibbons = (
  samples: readonly SplineSample[],
  materials: Record<SurfaceType, THREE.Material>,
  group: THREE.Group,
  taperEndsMeters = 0,
  totalLength = 0,
): void => {
  if (samples.length < 2) return;
  let runStart = 0;
  for (let i = 1; i <= samples.length; i++) {
    const isEnd = i === samples.length;
    const changed = !isEnd && samples[i]!.surface !== samples[runStart]!.surface;
    if (isEnd || changed) {
      const sliceEnd = Math.min(samples.length, i + 1);
      const slice = samples.slice(runStart, sliceEnd);
      if (slice.length >= 2) {
        const surf = samples[runStart]!.surface;
        const uvRate = surf === 'stairs' ? 0.14 : surf === 'turf' ? 0.065 : 0.085;
        group.add(
          buildSurfaceSubRibbon(slice, materials[surf], uvRate, 0.02, taperEndsMeters, totalLength),
        );
      }
      runStart = i;
    }
  }
};

/** Soft feathered transition decal bridging adjacent surface textures seamlessly! */
const buildSurfaceTransitionDecals = (
  samples: readonly SplineSample[],
  group: THREE.Group,
): THREE.Texture[] => {
  const created: THREE.Texture[] = [];
  const makeTransTex = (): THREE.CanvasTexture => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0.0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.52)');
    grad.addColorStop(0.55, 'rgba(255,255,255,0.52)');
    grad.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    // Subtle cross-joint racing threshold line
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.fillRect(16, 60, 224, 8);
    const tex = configureCanvasTex(c, false);
    created.push(tex);
    return tex;
  };
  const transTex = makeTransTex();
  const transMat = new THREE.MeshBasicMaterial({
    map: transTex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  for (let i = 1; i < samples.length; i++) {
    if (samples[i]!.surface !== samples[i - 1]!.surface) {
      const s = samples[i]!;
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry((s.width as number) - 0.8, 3.8),
        transMat,
      );
      strip.position.set(s.position.x, s.position.y + 0.048, s.position.z);
      strip.rotation.order = 'YXZ';
      strip.rotation.y = Math.atan2(s.forward.x, s.forward.z);
      strip.rotation.x = -Math.PI / 2;
      group.add(strip);
    }
  }
  return created;
};

/** Subtle 3D beveled stone stair nosing strips along stairs sections for light & shadow depth! */
const buildStairStepRidges = (samples: readonly SplineSample[], group: THREE.Group): void => {
  const stepMat = createAnimeToonMaterial(0xcab99b);
  const riserGeo = new THREE.BoxGeometry(1, 0.024, 0.24);
  const stairSamples = samples.filter((s) => s.surface === 'stairs');
  if (stairSamples.length === 0) return;

  const mesh = new THREE.InstancedMesh(riserGeo, stepMat, stairSamples.length);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  const m = new THREE.Matrix4();
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const scl = new THREE.Vector3();
  const up = new THREE.Vector3();
  const wUp = new THREE.Vector3(0, 1, 0);
  const qTilt = new THREE.Quaternion();
  const qYaw = new THREE.Quaternion();

  stairSamples.forEach((s, idx) => {
    p.set(s.position.x, s.position.y + 0.014, s.position.z);
    up.set(s.up.x, s.up.y, s.up.z).normalize();
    qTilt.setFromUnitVectors(wUp, up);
    qYaw.setFromAxisAngle(wUp, Math.atan2(s.forward.x, s.forward.z));
    q.copy(qTilt).multiply(qYaw);
    scl.set((s.width as number) - 1.5, 1, 1);
    m.compose(p, q, scl);
    mesh.setMatrixAt(idx, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  group.add(mesh);
};

const buildDeckSkirt = (
  samples: readonly SplineSample[],
  material: THREE.Material,
): THREE.Mesh => {
  const positions: number[] = [];
  const indices: number[] = [];
  const depth = 1.85;

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i]!;
    const hw = (s.width as number) * 0.5 + 0.42;
    const topY = -0.02;
    positions.push(
      s.position.x - s.right.x * hw,
      s.position.y - s.right.y * hw + topY,
      s.position.z - s.right.z * hw,
      s.position.x - s.right.x * hw,
      s.position.y - s.right.y * hw - depth,
      s.position.z - s.right.z * hw,
      s.position.x + s.right.x * hw,
      s.position.y + s.right.y * hw + topY,
      s.position.z + s.right.z * hw,
      s.position.x + s.right.x * hw,
      s.position.y + s.right.y * hw - depth,
      s.position.z + s.right.z * hw,
    );
    if (i < samples.length - 1) {
      const b = i * 4;
      const n = (i + 1) * 4;
      indices.push(b, b + 1, n, b + 1, n + 1, n);
      indices.push(b + 2, n + 2, b + 3, b + 3, n + 2, n + 3);
      indices.push(b + 1, b + 3, n + 1, b + 3, n + 3, n + 1);
      indices.push(b, n, b + 2, b + 2, n, n + 2);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, material);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
};

const SUNBEAM_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SUNBEAM_FRAG = /* glsl */ `
  varying vec2 vUv;
  void main() {
    float vFade = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
    float edgeFade = sin(vUv.x * 3.14159) * 0.65;
    float alpha = vFade * edgeFade * 0.085;
    gl_FragColor = vec4(1.0, 0.94, 0.72, alpha);
  }
`;

/** Lush organic woodland canopy tunnel with painterly alpha-cutout foliage cards + golden sunbeams! */
const buildLushForestTunnel = (
  track: CompiledTrack,
  group: THREE.Group,
  foliage: FoliageCardAssets,
): void => {
  const rng = createViewRng(777);
  const bankMat = createAnimeToonMaterial(0x46883e);
  const trunkMat = createAnimeToonMaterial(0x5a3e2e);

  const trunkGeo = new THREE.CylinderGeometry(0.42, 0.72, 19, 8);
  const beamGeo = new THREE.ConeGeometry(4.2, 23, 14, 1, true);
  const beamMat = new THREE.ShaderMaterial({
    vertexShader: SUNBEAM_VERT,
    fragmentShader: SUNBEAM_FRAG,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const bankPositions: number[] = [];
  const bankIndices: number[] = [];

  for (const tunnel of track.tunnels) {
    const steps = 42;
    for (let i = 0; i <= steps; i++) {
      const t = tunnel.startT + ((tunnel.endT - tunnel.startT) * i) / steps;
      const s = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, t);
      const hw = (s.width as number) * 0.5 + 0.35;
      // Smoothly taper earth banks down at tunnel entry/exit (eliminates abrupt vertical cliff cuts!)
      const edgeTaper = Math.min(1, Math.min(i, steps - i) / 5);
      const bankTopY = s.position.y - 0.1 - (1 - edgeTaper) * 4.5;
      const bankOutY = s.position.y - 14.0;

      for (const side of [-1, 1]) {
        const innerX = s.position.x + s.right.x * side * hw;
        const innerZ = s.position.z + s.right.z * side * hw;
        const outerX = s.position.x + s.right.x * side * (hw + 22);
        const outerZ = s.position.z + s.right.z * side * (hw + 22);
        bankPositions.push(
          innerX, bankTopY, innerZ,
          outerX, bankOutY, outerZ,
        );
      }

      if (i < steps) {
        const b = i * 4;
        const n = (i + 1) * 4;
        bankIndices.push(b, n, b + 1, b + 1, n, n + 1);
        bankIndices.push(b + 2, b + 3, n + 2, b + 3, n + 3, n + 2);
      }

      if (i % 2 === 0) {
        for (const side of [-1, 1]) {
          const offset = hw + 2.5 + rng() * 1.4;
          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.set(
            s.position.x + s.right.x * side * offset,
            s.position.y + 1.65,
            s.position.z + s.right.z * side * offset,
          );
          trunk.rotation.z = side * (0.14 + rng() * 0.12);
          trunk.castShadow = true;
          group.add(trunk);
        }
      }

      // Layered alpha-cutout painted woodland canopy clusters
      const archPuffs = 7;
      for (let k = 0; k < archPuffs; k++) {
        const frac = k / (archPuffs - 1);
        const ang = frac * Math.PI;
        const rX = hw + 6.8 + (rng() - 0.5) * 1.4;
        const rY = 11.2 + Math.sin(ang) * 3.0 + (rng() - 0.5) * 1.2;
        const rPick = rng();
        const mat =
          rPick > 0.85
            ? foliage.sakuraMat
            : rPick > 0.4
              ? foliage.forestMat
              : foliage.forestDeepMat;
        const puff = new THREE.Mesh(foliage.clusterGeo, mat);
        puff.position.set(
          s.position.x + s.right.x * Math.cos(ang) * rX,
          s.position.y + Math.sin(ang) * rY + 2.9,
          s.position.z + s.right.z * Math.cos(ang) * rX,
        );
        puff.rotation.y = rng() * Math.PI * 2;
        const sc = 3.1 + rng() * 1.9;
        puff.scale.set(sc * 1.2, sc * 0.88, sc * 1.22);
        group.add(puff);
      }

      // Diagonal dappled sunlit golden shafts slicing down through forest tunnel!
      if (i % 6 === 3) {
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.position.set(
          s.position.x + s.right.x * (rng() - 0.5) * 4,
          s.position.y + 6.5,
          s.position.z + s.right.z * (rng() - 0.5) * 4,
        );
        beam.rotation.z = -0.34;
        beam.rotation.x = 0.12;
        group.add(beam);
      }
    }
  }

  if (bankPositions.length > 0) {
    const bankGeo = new THREE.BufferGeometry();
    bankGeo.setAttribute('position', new THREE.Float32BufferAttribute(bankPositions, 3));
    bankGeo.setIndex(bankIndices);
    bankGeo.computeVertexNormals();
    const bankMesh = new THREE.Mesh(bankGeo, bankMat);
    bankMesh.receiveShadow = true;
    bankMesh.material.side = THREE.DoubleSide;
    group.add(bankMesh);
  }
};

/** Coastal islands with sandy beach -> cliff rock strata -> vibrant emerald meadow vertex colors! */
const buildSculptedIslands = (group: THREE.Group, foliage: FoliageCardAssets): void => {
  const rng = createViewRng(5512);
  const sandMat = createAnimeToonMaterial(0xf5dfad);
  const foamMat = new THREE.MeshBasicMaterial({
    color: 0xe6f8ff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
  });
  const cedarMat = createFoliageMaterial(0x88e662, 0x329e4c, 0x1d5f42);
  const trunkMat = createAnimeToonMaterial(0x593d2e);
  const cliffMat = createAnimeToonMaterial(0x7e8899);
  const grassStrataMat = new THREE.MeshToonMaterial({ vertexColors: true });

  const cSand = new THREE.Color(0xf0d8a5);
  const cRock = new THREE.Color(0x90877a);
  const cGrassMid = new THREE.Color(0x3a9a44);
  const cGrassTop = new THREE.Color(0x6dd257);
  const tmpCol = new THREE.Color();

  const buildIsland = (
    cx: number,
    cz: number,
    radius: number,
    height: number,
    addLighthouse = false,
    addShrineHall = false,
  ): void => {
    const segs = 32;
    const geo = new THREE.PlaneGeometry(radius * 2, radius * 2, segs, segs);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const d = Math.hypot(x, z) / radius;
      const ridge =
        Math.sin(x * 0.045 + cx * 0.1) * 0.2 +
        Math.cos(z * 0.055 + cz * 0.1) * 0.16;
      const mound = Math.max(0, 1 - d * d) * (1 + ridge);
      const y = -5.5 + mound * (height + 5.5);
      pos.setY(i, y);

      // Height + slope coastal strata coloring!
      const hNorm = Math.max(0, Math.min(1, (y + 3.5) / (height + 2)));
      if (hNorm < 0.12) tmpCol.copy(cSand);
      else if (hNorm < 0.28) tmpCol.copy(cRock).lerp(cGrassMid, (hNorm - 0.12) / 0.16);
      else tmpCol.copy(cGrassMid).lerp(cGrassTop, Math.min(1, (hNorm - 0.28) / 0.65));

      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const island = new THREE.Mesh(geo, grassStrataMat);
    island.position.set(cx, 0, cz);
    island.receiveShadow = true;
    group.add(island);

    const shore = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.9, radius * 1.02, 2.2, 28),
      sandMat,
    );
    shore.position.set(cx, -3.5, cz);
    group.add(shore);

    const foam = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.98, radius * 1.14, 36),
      foamMat,
    );
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(cx, -3.62, cz);
    group.add(foam);

    // Painterly alpha-cutout card cluster trees
    const treeCount = Math.min(28, Math.floor(radius * 0.36));
    const trunkGeo = new THREE.CylinderGeometry(0.4, 0.65, 5.2, 6);
    for (let t = 0; t < treeCount; t++) {
      const ang = rng() * Math.PI * 2;
      const dist = radius * (0.12 + rng() * 0.62);
      const lx = Math.cos(ang) * dist;
      const lz = Math.sin(ang) * dist;
      const d = dist / radius;
      const ly = -3.8 + Math.max(0, 1 - d * d) * (height + 4.2);
      if (ly < 0.2) continue;

      const isSakura = rng() > 0.72;
      const mat = isSakura ? foliage.sakuraMat : rng() > 0.4 ? foliage.forestMat : foliage.forestDeepMat;
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(cx + lx, ly + 1.5, cz + lz);
      group.add(trunk);

      const sc = 3.0 + rng() * 2.5;
      const c1 = new THREE.Mesh(foliage.clusterGeo, mat);
      c1.position.set(cx + lx, ly + 4.8 + sc * 0.35, cz + lz);
      c1.rotation.y = rng() * Math.PI * 2;
      c1.scale.set(sc * 1.15, sc * 0.88, sc * 1.12);
      const c2 = new THREE.Mesh(foliage.clusterGeo, mat);
      c2.position.set(cx + lx + sc * 0.55, ly + 4.4 + sc * 0.2, cz + lz - sc * 0.3);
      c2.rotation.y = rng() * Math.PI * 2;
      c2.scale.set(sc * 0.78, sc * 0.68, sc * 0.78);
      group.add(c1, c2);
    }

    if (addLighthouse) {
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 3.6, 15, 16),
        createAnimeToonMaterial(0xffffff),
      );
      base.position.set(cx, height + 5.0, cz);
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(2.85, 3.1, 3.8, 16),
        createAnimeToonMaterial(0xdc2626),
      );
      band.position.set(cx, height + 8.5, cz);
      const lantern = new THREE.Mesh(
        new THREE.CylinderGeometry(1.9, 1.9, 2.2, 12),
        new THREE.MeshBasicMaterial({ color: 0xfff59d }),
      );
      lantern.position.set(cx, height + 13.5, cz);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.8, 2.6, 16),
        createAnimeToonMaterial(0xdc2626),
      );
      roof.position.set(cx, height + 15.8, cz);
      group.add(base, band, lantern, roof);
    }

    if (addShrineHall) {
      // Iconic coastal shrine pavilion roof crowning the island behind the torii stairs!
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(16, 6.5, 10),
        createAnimeToonMaterial(0xfcf4e3),
      );
      wall.position.set(cx, height + 2.5, cz);
      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(16.5, 1.2, 10.4),
        createAnimeToonMaterial(0xdc2626),
      );
      trim.position.set(cx, height + 4.8, cz);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(13.5, 6.5, 4),
        createAnimeToonMaterial(0x1f2937),
      );
      roof.rotation.y = Math.PI * 0.25;
      roof.scale.set(1.15, 0.85, 0.78);
      roof.position.set(cx, height + 8.4, cz);
      group.add(wall, trim, roof);
    }
  };

  buildIsland(-105, -240, 82, 34);
  buildIsland(-130, -110, 74, 24);
  buildIsland(345, -230, 86, 32, true);
  buildIsland(320, -20, 72, 22, false, true);
  buildIsland(150, 185, 92, 18);
  buildIsland(-115, 115, 72, 20);

  const stacks: [number, number, number, number][] = [
    [15, -425, 18, 22],
    [140, -520, 22, 26],
    [290, -470, 20, 24],
    [195, -295, 13, 15],
  ];
  for (const [x, z, r, h] of stacks) {
    const rockGeo = new THREE.IcosahedronGeometry(r, 2);
    const rp = rockGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rp.count; i++) {
      const vx = rp.getX(i);
      const vy = rp.getY(i);
      const vz = rp.getZ(i);
      const noise = 0.85 + 0.28 * Math.sin(vx * 0.25 + x) * Math.cos(vz * 0.25 + z);
      rp.setXYZ(i, vx * noise, vy * (h / r) * 0.58 * (vy > 0 ? 1.15 : 0.7), vz * noise);
    }
    rockGeo.computeVertexNormals();
    const stack = new THREE.Mesh(rockGeo, cliffMat);
    stack.position.set(x, h * 0.12 - 3.0, z);
    group.add(stack);

    const moss = new THREE.Mesh(new THREE.SphereGeometry(r * 0.55, 12, 8), cedarMat);
    moss.position.set(x, h * 0.45 - 2.0, z);
    moss.scale.set(1.12, 0.35, 1.0);
    group.add(moss);

    const foam = new THREE.Mesh(new THREE.RingGeometry(r * 0.9, r * 1.24, 28), foamMat);
    foam.rotation.x = -Math.PI / 2;
    foam.position.set(x, -3.62, z);
    group.add(foam);
  }
};

/** Scatter graphic Grand Prix flags, animated cheering crowds, sakura avenues & 3D grass tufts! */
const buildFestivalDetails = (
  track: CompiledTrack,
  group: THREE.Group,
  foliage: FoliageCardAssets,
  supports: ReturnType<typeof addSupports>,
): {
  update: (elapsedSec: number) => void;
  dispose: () => void;
} => {
  const rng = createViewRng(2026);
  const poleMat = createAnimeToonMaterial(0xf8fafc);
  const flagTextures = [
    createGraphicFlagTexture('#0284c7', '#facc15', 'GP'),
    createGraphicFlagTexture('#0f766e', '#fde047', 'SR'),
    createGraphicFlagTexture('#2563eb', '#38bdf8', '01'),
    createGraphicFlagTexture('#7c3aed', '#facc15', '⚡'),
  ];
  const flagMaterials = flagTextures.map(
    (tex) => new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }),
  );
  const flags: THREE.Mesh[] = [];
  const flagGeo = new THREE.PlaneGeometry(1.9, 0.98, 4, 1);
  const poleGeo = new THREE.CylinderGeometry(0.055, 0.07, 4.6, 8);

  for (let i = 0; i < track.samples.length - 1; i += 10) {
    const s = track.samples[i]!;
    if (s.t > 0.14 && s.t < 0.31) continue;
    const hw = (s.width as number) * 0.5 + 0.72;
    for (const side of [-1, 1]) {
      const nearFork = track.branchList.some(
        (b) => b.side === side && s.t >= b.forkT - 0.025 && s.t <= b.mergeT + 0.025,
      );
      if (nearFork) continue;
      const pole = new THREE.Mesh(poleGeo, poleMat);
      const px = s.position.x + s.right.x * side * hw;
      const pz = s.position.z + s.right.z * side * hw;
      pole.position.set(px, s.position.y + 2.3, pz);
      group.add(pole);

      const fMat = flagMaterials[(i + (side > 0 ? 1 : 0)) % flagMaterials.length]!;
      const flag = new THREE.Mesh(flagGeo, fMat);
      flag.position.set(px + s.right.x * side * 0.95, s.position.y + 4.05, pz + s.right.z * side * 0.95);
      flag.rotation.y = Math.atan2(s.forward.x, s.forward.z) + Math.PI * 0.5;
      flag.userData.baseRotY = flag.rotation.y;
      flag.userData.phase = i * 0.7 + side;
      group.add(flag);
      flags.push(flag);
    }
  }

  // Animated cheering crowd silhouettes tucked inside every grandstand!
  const crowdGeo = new THREE.CapsuleGeometry(0.18, 0.36, 4, 8);
  const crowdMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const crowdPalette = [0x0ea5e9, 0xfacc15, 0xf43f5e, 0x22c55e, 0xa855f7, 0xfb923c, 0xffffff];
  const standAnchors = track.props.filter((p) => p.kind === 'grandstand');
  const perStand = 48;
  const totalCrowd = standAnchors.length * perStand;
  let crowdMesh: THREE.InstancedMesh | null = null;
  const crowdBase: { x: number; y: number; z: number; yaw: number; phase: number }[] = [];

  if (totalCrowd > 0) {
    crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, totalCrowd);
    const tmpCol = new THREE.Color();
    let idx = 0;

    for (const anchor of standAnchors) {
      const s = sampleTrackAtNormalizedT(track, anchor.branchId, anchor.t);
      const yaw = Math.atan2(s.forward.x, s.forward.z) + (anchor.yawOffset as number);
      for (let k = 0; k < perStand; k++) {
        const tier = k % 4;
        const col = Math.floor(k / 4);
        const cols = Math.ceil(perStand / 4);
        // Keep spectators strictly inside the grandstand stepped seating tiers (local X = ±5.4, local Z = 1.6..-1.8)
        const along = ((col / Math.max(1, cols - 1)) - 0.5) * 10.6 * anchor.scale;
        const depthLocal = (1.55 - tier * 1.08) * anchor.scale;
        const lx = along * Math.cos(yaw) + depthLocal * Math.sin(yaw);
        const lz = -along * Math.sin(yaw) + depthLocal * Math.cos(yaw);
        const cx = s.position.x + s.right.x * (anchor.lateralOffset as number) + lx;
        const cy = s.position.y + (1.18 + tier * 0.88) * anchor.scale;
        const cz = s.position.z + s.right.z * (anchor.lateralOffset as number) + lz;
        crowdBase.push({ x: cx, y: cy, z: cz, yaw, phase: rng() * Math.PI * 2 });
        tmpCol.setHex(crowdPalette[Math.floor(rng() * crowdPalette.length)]!);
        crowdMesh.setColorAt(idx, tmpCol);
        idx += 1;
      }
    }
    if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
    group.add(crowdMesh);
  }

  // Instanced lush 3D grass blade tufts lining turf track borders!
  const tuftGeo = new THREE.ConeGeometry(0.18, 0.56, 4);
  const tuftMat = createFoliageMaterial(0x7be45b, 0x229944, 0x104c2c);
  const turfSamples = track.samples.filter((s) => s.surface === 'turf');
  const tuftCount = turfSamples.length * 4;
  if (tuftCount > 0) {
    const tufts = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const scl = new THREE.Vector3(1, 1, 1);
    let idx = 0;
    for (const s of turfSamples) {
      const hw = (s.width as number) * 0.5;
      for (const side of [-1, 1]) {
        for (let k = 0; k < 2; k++) {
          const off = hw + 0.35 + rng() * 0.65;
          p.set(
            s.position.x + s.right.x * side * off,
            s.position.y + 0.2,
            s.position.z + s.right.z * side * off,
          );
          q.setFromEuler(new THREE.Euler((rng() - 0.5) * 0.3, rng() * Math.PI, (rng() - 0.5) * 0.3));
          scl.set(0.8 + rng() * 0.5, 0.7 + rng() * 0.8, 0.8 + rng() * 0.5);
          m.compose(p, q, scl);
          tufts.setMatrixAt(idx++, m);
        }
      }
    }
    tufts.instanceMatrix.needsUpdate = true;
    group.add(tufts);
  }

  // Blooming painterly alpha-cutout sakura avenues framing shrine torii stairs!
  const trunkMat = createAnimeToonMaterial(0x4e3228);

  const tGeo = new THREE.CylinderGeometry(0.28, 0.48, 5.2, 8);
  for (let t = 0.78; t <= 0.92; t += 0.028) {
    const s = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, t);
    const hw = (s.width as number) * 0.5 + 3.4;
    for (const side of [-1, 1]) {
      const bx = s.position.x + s.right.x * side * hw;
      const bz = s.position.z + s.right.z * side * hw;
      // Keep the full branch envelope free even where the alley rejoins the avenue.
      if (track.branchList.some(branch => branch.samples.some(p =>
        Math.hypot(p.position.x - bx, p.position.z - bz) < p.width / 2 + 3.5))) continue;
      const ground = s.position.y + s.right.y * side * hw;
      supports.planter(bx, ground, bz);
      const trunk = new THREE.Mesh(tGeo, trunkMat);
      trunk.position.set(bx, ground + 2.4, bz);
      group.add(trunk);

      const cx = s.position.x + s.right.x * side * (hw - 0.5);
      const cz = s.position.z + s.right.z * side * (hw - 0.5);
      const c1 = new THREE.Mesh(
        foliage.clusterGeo,
        side > 0 ? foliage.sakuraMat : foliage.sakuraBrightMat,
      );
      c1.position.set(cx, ground + 5.7, cz);
      c1.rotation.y = rng() * Math.PI * 2;
      c1.scale.set(2.35, 1.65, 2.35);
      const c2 = new THREE.Mesh(foliage.clusterGeo, foliage.sakuraBrightMat);
      c2.position.set(cx - s.right.x * side * 1.2, ground + 6.45, cz - s.right.z * side * 1.2);
      c2.rotation.y = rng() * Math.PI * 2;
      c2.scale.set(1.78, 1.3, 1.78);
      const c3 = new THREE.Mesh(foliage.clusterGeo, foliage.sakuraMat);
      c3.position.set(cx + s.right.x * side * 1.05, ground + 5.1, cz + s.right.z * side * 1.05);
      c3.rotation.y = rng() * Math.PI * 2;
      c3.scale.set(1.9, 1.26, 1.9);
      group.add(c1, c2, c3);
    }
  }

  // Shortcut chevron signboards
  for (const branch of track.branchList) {
    const forkSample = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, branch.forkT - 0.012);
    const hw = (forkSample.width as number) * 0.5;
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 256;
    signCanvas.height = 96;
    const ctx = signCanvas.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SHORTCUT ▸', 128, 48);

    const signTex = configureCanvasTex(signCanvas, false);
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 1.4),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }),
    );
    signMesh.position.set(
      forkSample.position.x + forkSample.right.x * branch.side * (hw + 1.8),
      forkSample.position.y + 3.2,
      forkSample.position.z + forkSample.right.z * branch.side * (hw + 1.8),
    );
    signMesh.rotation.y = Math.atan2(-forkSample.forward.x, -forkSample.forward.z);
    const postHeight = 3.2 - forkSample.right.y * branch.side * (hw + 1.8);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.15, postHeight, 8), poleMat);
    post.position.copy(signMesh.position);
    post.position.y -= postHeight / 2;
    post.position.x += forkSample.forward.x * 0.2;
    post.position.z += forkSample.forward.z * 0.2;
    supports.base(post.position.x, signMesh.position.y - postHeight, post.position.z, 0.72);
    group.add(post);
    group.add(signMesh);
  }

  const scratchM = new THREE.Matrix4();
  const scratchP = new THREE.Vector3();
  const scratchQ = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const scratchS = new THREE.Vector3(1, 1, 1);

  return {
    update(elapsedSec) {
      for (const f of flags) {
        const base = f.userData.baseRotY as number;
        const ph = f.userData.phase as number;
        f.rotation.y = base + Math.sin(elapsedSec * 5.2 + ph) * 0.22;
      }
      if (crowdMesh) {
        for (let i = 0; i < crowdBase.length; i++) {
          const c = crowdBase[i]!;
          const hop = Math.abs(Math.sin(elapsedSec * 4.5 + c.phase)) * 0.2;
          scratchP.set(c.x, c.y + hop, c.z);
          scratchQ.setFromAxisAngle(up, c.yaw);
          scratchM.compose(scratchP, scratchQ, scratchS);
          crowdMesh.setMatrixAt(i, scratchM);
        }
        crowdMesh.instanceMatrix.needsUpdate = true;
      }
    },
    dispose() {
      flagTextures.forEach((t) => t.dispose());
      flagMaterials.forEach((m) => m.dispose());
    },
  };
};

const createPropPlacementMatrix = (
  sample: SplineSample,
  lateralOffset: number,
  scale: number,
  yawOffset: number,
  sinkY = 0,
): THREE.Matrix4 => {
  const mat = new THREE.Matrix4();
  const pos = new THREE.Vector3(
    sample.position.x + sample.right.x * lateralOffset,
    sample.position.y + sample.right.y * lateralOffset + sinkY,
    sample.position.z + sample.right.z * lateralOffset,
  );
  const yaw = Math.atan2(sample.forward.x, sample.forward.z) + yawOffset;
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0));
  const scl = new THREE.Vector3(scale, scale, scale);
  mat.compose(pos, q, scl);
  return mat;
};

export interface BuiltTrackHandle {
  readonly group: THREE.Group;
  readonly loadedPropKinds: number;
  update(elapsedSec: number): void;
  dispose(): void;
}

export const buildTrackWorld = (
  scene: THREE.Scene,
  track: CompiledTrack,
  onPropsLoaded?: (count: number) => void,
): BuiltTrackHandle => {
  const group = new THREE.Group();
  scene.add(group);

  const surfaceTextures = createSurfaceTextures();
  const surfaceMaterials: Record<SurfaceType, THREE.Material> = {
    asphalt: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.asphalt, side: THREE.DoubleSide }),
    turf: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.turf, side: THREE.DoubleSide }),
    dirt: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.dirt, side: THREE.DoubleSide }),
    shallow_water: new THREE.MeshStandardMaterial({
      map: surfaceTextures.shallow_water,
      roughness: 0.12,
      metalness: 0.3,
      side: THREE.DoubleSide,
    }),
    stairs: createAnimeToonMaterial(0xffffff, { map: surfaceTextures.stairs, side: THREE.DoubleSide }),
  };

  const skirtMat = createAnimeToonMaterial(0xdbe3ec, { side: THREE.DoubleSide });

  const service = serviceRoad(track);
  if (service.length) {
    buildTexturedTrackRibbons(service, surfaceMaterials, group);
    group.add(buildDeckSkirt(service, skirtMat));
  }
  buildTexturedTrackRibbons(track.samples, surfaceMaterials, group);
  group.add(buildDeckSkirt(track.samples, skirtMat));
  const transitionTextures = buildSurfaceTransitionDecals(track.samples, group);
  buildStairStepRidges(track.samples, group);

  // Render every branch seamlessly down to its snapped fork/merge endpoints (zero cut gaps!)
  for (const branch of track.branchList) {
    if (branch.samples.length >= 2) {
      buildTexturedTrackRibbons(
        branch.samples,
        surfaceMaterials,
        group,
        28.0,
        branch.length as number,
      );
      group.add(
        buildDeckSkirt(
          branch.samples,
          skirtMat,
        ),
      );
      buildStairStepRidges(branch.samples, group);
    }
  }

  // Crisp checkered Start / Finish line decals
  const checkerTex = createCheckeredLineTexture();
  const checkerMat = new THREE.MeshBasicMaterial({ map: checkerTex, side: THREE.DoubleSide });
  for (const tLine of [0.0085, 0.992]) {
    const ls = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, tLine);
    const decal = new THREE.Mesh(
      new THREE.PlaneGeometry((ls.width as number) - 1.2, 3.0),
      checkerMat,
    );
    decal.position.set(ls.position.x, ls.position.y + 0.055, ls.position.z);
    decal.rotation.order = 'YXZ';
    decal.rotation.y = Math.atan2(ls.forward.x, ls.forward.z);
    decal.rotation.x = -Math.PI / 2;
    group.add(decal);
  }

  const foliage = createFoliageCardAssets();
  buildLushForestTunnel(track, group, foliage);
  const shade = canopy();
  const shadows: THREE.Mesh[] = [];
  for (const tunnel of track.tunnels) {
    if (tunnel.style !== 'forest_canopy') continue;
    const lane = track.samples.filter(s => s.t >= tunnel.startT && s.t <= tunnel.endT);
    if (lane.length < 2) continue;
    const strip = buildSurfaceSubRibbon(lane, shade.material, 1/48, 0.021);
    const colors: number[] = [];
    for (const s of lane) {
      const edge = Math.min(s.t-tunnel.startT, tunnel.endT-s.t);
      const a = THREE.MathUtils.smoothstep(edge, 0, 0.023);
      colors.push(1,1,1,a,1,1,1,a);
    }
    strip.geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
    strip.renderOrder = -2;
    group.add(strip);
    shadows.push(strip);
  }
  const stacks = track.biome === 'coastal_shrine' ? seaStacks(group) : null;
  const markers = track.biome === 'coastal_shrine' ? coastalMarkers(group, track) : null;

  if (track.biome === 'coastal_shrine') {
    buildSculptedIslands(group, foliage);
  } else {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1800, 1800),
      createAnimeToonMaterial(0x309848),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.3;
    ground.receiveShadow = true;
    group.add(ground);
  }

  const supports = addSupports(group, track);
  supports.piers(service);
  const festival = buildFestivalDetails(track, group, foliage, supports);
  const propGroup = new THREE.Group();
  group.add(propGroup);

  const bannerTex = createStartBannerTexture();
  const standBannerA = createGrandstandBannerTexture('STRIDE GRAND PRIX', '#025ea8', '#facc15');
  const standBannerB = createGrandstandBannerTexture('COASTAL SHRINE CUP', '#b91c1c', '#fde047');
  const jumbotronTex = createJumbotronTexture(track.totalLength as number);
  const distanceDiscTextures: THREE.CanvasTexture[] = [];
  let loadedPropKinds = 0;
  const loader = new GLTFLoader();
  const propKinds: readonly StadiumPropKind[] = [
    'start_gate',
    'guardrail',
    'bridge_pillar',
    'torii_gate',
    'grandstand',
    'lantern',
    'stairs_step',
    'scoreboard',
    'light_tower',
    'distance_pole',
  ];

  const loadPropModels = async (): Promise<void> => {
    const templates = new Map<StadiumPropKind, THREE.Group>();
    const templateMaxY = new Map<StadiumPropKind, number>();

    await Promise.all(
      propKinds.map(async (kind) => {
        try {
          const gltf = await loader.loadAsync(`/assets/props/${kind}.glb`);
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              for (const m of mats) {
                if (m instanceof THREE.MeshStandardMaterial) {
                  m.metalness = Math.min(m.metalness, 0.25);
                  m.roughness = Math.max(m.roughness, 0.42);
                  if (kind === 'lantern' && obj.name.includes('glow')) {
                    m.emissive = new THREE.Color(0xffb703);
                    m.emissiveIntensity = 2.6;
                  } else if (kind === 'light_tower' && obj.name.includes('lamps')) {
                    m.emissive = new THREE.Color(0xfff8dc);
                    m.emissiveIntensity = 1.6;
                  }
                }
              }
            }
          });
          const bbox = new THREE.Box3().setFromObject(gltf.scene);
          templateMaxY.set(kind, bbox.max.y);
          templates.set(kind, gltf.scene);
          loadedPropKinds += 1;
        } catch {
          // Graceful fallback
        }
      }),
    );

    let standIdx = 0;
    for (const anchor of track.props) {
      const tpl = templates.get(anchor.kind);
      if (!tpl) continue;
      const sample = sampleTrackAtNormalizedT(track, anchor.branchId, anchor.t);
      const clone = tpl.clone(true);

      let sinkY = 0;
      if (anchor.kind === 'bridge_pillar') {
        const maxY = templateMaxY.get('bridge_pillar') ?? 26.0;
        sinkY = -maxY * anchor.scale - 1.65;
      }

      const mat = createPropPlacementMatrix(
        sample,
        anchor.lateralOffset as number,
        anchor.scale,
        anchor.yawOffset as number,
        sinkY,
      );
      clone.applyMatrix4(mat);
      propGroup.add(clone);

      const yaw = Math.atan2(sample.forward.x, sample.forward.z) + (anchor.yawOffset as number);

      // Dress start_gate with crisp dual Grand Prix banners + glowing race start signal lights!
      if (anchor.kind === 'start_gate') {
        const bannerMat = new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.FrontSide });
        const frontPlane = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 1.38), bannerMat);
        frontPlane.position.set(sample.position.x, sample.position.y + 8.15, sample.position.z);
        frontPlane.rotation.y = yaw;
        frontPlane.translateZ(0.86);

        const rearPlane = new THREE.Mesh(new THREE.PlaneGeometry(16.2, 1.38), bannerMat);
        rearPlane.position.set(sample.position.x, sample.position.y + 8.15, sample.position.z);
        rearPlane.rotation.y = yaw + Math.PI;
        rearPlane.translateZ(0.86);
        propGroup.add(frontPlane, rearPlane);

        // Glowing racing gantry green light pods
        const lightGeo = new THREE.SphereGeometry(0.24, 10, 8);
        const lightMat = new THREE.MeshBasicMaterial({ color: 0x4ade80 });
        for (let l = -2; l <= 2; l++) {
          for (const dir of [-1, 1]) {
            const pod = new THREE.Mesh(lightGeo, lightMat);
            pod.position.set(sample.position.x, sample.position.y + 7.22, sample.position.z);
            pod.rotation.y = yaw;
            pod.translateX(l * 2.8);
            pod.translateZ(dir * 0.92);
            propGroup.add(pod);
          }
        }
      }

      // Dress grandstand with bold sponsor fascia banners, architectural side stripes & VIP glass windows!
      if (anchor.kind === 'grandstand') {
        const tex = standIdx % 2 === 0 ? standBannerA : standBannerB;
        const accentHex = standIdx % 2 === 0 ? 0x0284c7 : 0xb91c1c;
        standIdx += 1;
        const baseX = sample.position.x + sample.right.x * (anchor.lateralOffset as number);
        const baseY = sample.position.y;
        const baseZ = sample.position.z + sample.right.z * (anchor.lateralOffset as number);

        const fascia = new THREE.Mesh(
          new THREE.PlaneGeometry(14.6 * anchor.scale, 1.6 * anchor.scale),
          new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }),
        );
        fascia.position.set(baseX, baseY + 5.75 * anchor.scale, baseZ);
        fascia.rotation.y = yaw;
        fascia.translateZ(3.52 * anchor.scale);
        propGroup.add(fascia);

        // Architectural side stripes & dark-blue stadium glass windows on both grandstand flank walls
        const sideStripeMat = createAnimeToonMaterial(accentHex);
        const glassMat = new THREE.MeshBasicMaterial({ color: 0x1e3a5f });
        for (const side of [-1, 1]) {
          const stripe = new THREE.Mesh(
            new THREE.PlaneGeometry(6.2 * anchor.scale, 0.72 * anchor.scale),
            sideStripeMat,
          );
          stripe.position.set(baseX, baseY + 3.6 * anchor.scale, baseZ);
          stripe.rotation.y = yaw + side * Math.PI * 0.5;
          stripe.translateZ(7.08 * anchor.scale);
          propGroup.add(stripe);

          const win = new THREE.Mesh(
            new THREE.PlaneGeometry(4.6 * anchor.scale, 1.1 * anchor.scale),
            glassMat,
          );
          win.position.set(baseX, baseY + 2.35 * anchor.scale, baseZ);
          win.rotation.y = yaw + side * Math.PI * 0.5;
          win.translateZ(7.08 * anchor.scale);
          propGroup.add(win);
        }

        // Vivid stepped seating row accent bands across front face of stadium tiers
        for (let r = 0; r < 4; r++) {
          const rowStrip = new THREE.Mesh(
            new THREE.BoxGeometry(13.6 * anchor.scale, 0.28 * anchor.scale, 0.14 * anchor.scale),
            createAnimeToonMaterial(r % 2 === 0 ? 0x0284c7 : 0x38bdf8),
          );
          rowStrip.position.set(baseX, baseY + (0.85 + r * 0.88) * anchor.scale, baseZ);
          rowStrip.rotation.y = yaw;
          rowStrip.translateZ((2.5 - r * 1.15) * anchor.scale);
          propGroup.add(rowStrip);
        }

        // Ground coastal bay grandstands firmly with concrete pier foundations
        const pierDeck = new THREE.Mesh(
          new THREE.BoxGeometry(14.8 * anchor.scale, 12.1, 7.6 * anchor.scale),
          createAnimeToonMaterial(0xdbe3ec),
        );
        pierDeck.position.set(baseX, baseY - 6.02, baseZ);
        pierDeck.rotation.y = yaw;
        propGroup.add(pierDeck);
      }

      // Dress torii_gate with sacred braided shimenawa rope & white shide paper zigzags!
      if (anchor.kind === 'torii_gate') {
        const rope = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.22, 11.2, 10),
          createAnimeToonMaterial(0xd6be82),
        );
        rope.rotation.z = Math.PI * 0.5;
        rope.position.set(sample.position.x, sample.position.y + 5.65 * anchor.scale, sample.position.z);
        rope.rotation.y = yaw;
        propGroup.add(rope);

        const shideMat = createAnimeToonMaterial(0xfefefe, { side: THREE.DoubleSide });
        for (let sh = -2; sh <= 2; sh++) {
          const shide = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.85), shideMat);
          shide.position.set(sample.position.x, sample.position.y + 5.1 * anchor.scale, sample.position.z);
          shide.rotation.y = yaw;
          shide.translateX(sh * 2.1);
          shide.translateZ(0.28);
          propGroup.add(shide);
        }
      }

      if (anchor.kind === 'lantern') {
        supports.base(clone.position.x, clone.position.y, clone.position.z, 0.82);
        const glow = new THREE.Mesh(
          new THREE.SphereGeometry(0.45, 10, 10),
          new THREE.MeshBasicMaterial({
            color: 0xffd166,
            transparent: true,
            opacity: 0.48,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        );
        glow.position.set(
          sample.position.x + sample.right.x * (anchor.lateralOffset as number),
          clone.position.y + 1.85 * anchor.scale,
          sample.position.z + sample.right.z * (anchor.lateralOffset as number),
        );
        propGroup.add(glow);
      }
    }

    // Continuous arc-length spaced guardrails (5.8m pitch for 6.0m GLB = zero gaps!)
    const railTpl = templates.get('guardrail');
    if (railTpl) {
      const totalLen = track.totalLength as number;
      const startS = totalLen * 0.08;
      const endS = totalLen * 0.94;
      for (let sPos = startS; sPos <= endS; sPos += 5.8) {
        const t = sPos / totalLen;
        const s = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, t);
        const hw = (s.width as number) * 0.5 + 0.28;
        for (const side of [-1, 1]) {
          // Leave clean open merge/fork apron only on the branch side itself
          const nearFork = track.branchList.some(
            (b) =>
              b.side === side &&
              (Math.abs(t - b.forkT) < 0.024 || Math.abs(t - b.mergeT) < 0.024),
          );
          if (nearFork) continue;
          const rail = railTpl.clone(true);
          const mat = createPropPlacementMatrix(s, side * hw, 1.0, Math.PI * 0.5, 0);
          rail.applyMatrix4(mat);
          propGroup.add(rail);
        }
      }
    }

    // Giant Bob LED Jumbotron Scoreboards flanking the start/finish arena (grounded on bay piers!)
    const boardTpl = templates.get('scoreboard');
    const pierMat = createAnimeToonMaterial(0xdbe3ec);
    if (boardTpl) {
      const screenMat = new THREE.MeshBasicMaterial({ map: jumbotronTex, side: THREE.FrontSide });
      const legPierGeo = new THREE.BoxGeometry(2.6, 12.1, 2.6);
      for (const [tPos, lat] of [
        [0.088, -21.5],
        [0.935, -21.5],
      ] as const) {
        const bs = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, tPos);
        const bx = bs.position.x + bs.right.x * lat;
        const bz = bs.position.z + bs.right.z * lat;
        const yaw = Math.atan2(-bs.forward.x, -bs.forward.z) - Math.sign(lat) * 0.34;
        const holder = new THREE.Group();
        holder.position.set(bx, bs.position.y, bz);
        holder.rotation.y = yaw;
        holder.scale.setScalar(0.92);
        holder.add(boardTpl.clone(true));

        for (const legX of [-4.6, 4.6]) {
          const pier = new THREE.Mesh(legPierGeo, pierMat);
          pier.position.set(legX, -6.02, 0);
          holder.add(pier);
        }

        const frontScreen = new THREE.Mesh(new THREE.PlaneGeometry(13.8, 5.9), screenMat);
        frontScreen.position.set(0, 12.65, 0.58);
        const backScreen = new THREE.Mesh(new THREE.PlaneGeometry(13.8, 5.9), screenMat);
        backScreen.position.set(0, 12.65, -0.58);
        backScreen.rotation.y = Math.PI;
        holder.add(frontScreen, backScreen);
        propGroup.add(holder);
      }
    }

    // Bob sculpted stadium floodlight pylons framing start/finish straight (grounded on bay piers!)
    const towerTpl = templates.get('light_tower');
    if (towerTpl) {
      const towerPierGeo = new THREE.BoxGeometry(2.3, 12.1, 2.3);
      for (const [tPos, lat] of [
        [0.04, -22],
        [0.06, 22],
        [0.95, -22],
        [0.95, 22],
      ] as const) {
        const ts = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, tPos);
        const holder = new THREE.Group();
        holder.position.set(
          ts.position.x + ts.right.x * lat,
          ts.position.y,
          ts.position.z + ts.right.z * lat,
        );
        // tower_lamps faces local -Z in glTF Y-up; point local +Z away from track center
        holder.rotation.y = Math.atan2(ts.right.x * Math.sign(lat), ts.right.z * Math.sign(lat));
        holder.add(towerTpl.clone(true));
        const pier = new THREE.Mesh(towerPierGeo, pierMat);
        pier.position.set(0, -6.02, 0);
        holder.add(pier);
        propGroup.add(holder);
      }
    }

    // Bob beveled distance marker poles (200m, 400m, 600m, 800m, 1000m, 1200m)
    const poleTpl = templates.get('distance_pole');
    if (poleTpl) {
      const totalLen = track.totalLength as number;
      for (let distRem = 200; distRem <= totalLen - 150; distRem += 200) {
        const tMarker = 1 - distRem / totalLen;
        if (tMarker <= 0.04 || tMarker >= 0.96) continue;
        const ms = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, tMarker);
        const hw = (ms.width as number) * 0.5 + 0.95;
        const holder = new THREE.Group();
        holder.position.set(
          ms.position.x - ms.right.x * hw,
          ms.position.y,
          ms.position.z - ms.right.z * hw,
        );
        holder.rotation.y = Math.atan2(-ms.forward.x, -ms.forward.z);
        holder.add(poleTpl.clone(true));

        const discTex = createDistanceDiscTexture(String(Math.round(distRem / 100)));
        distanceDiscTextures.push(discTex);
        const discMat = new THREE.MeshBasicMaterial({ map: discTex, side: THREE.FrontSide });
        // Bob _disc spans local z ∈ [-0.09, +0.09] after Y-up export; mount faces strictly outside
        const frontDisc = new THREE.Mesh(new THREE.CircleGeometry(0.54, 20), discMat);
        frontDisc.position.set(0, 3.92, 0.115);
        const backDisc = new THREE.Mesh(new THREE.CircleGeometry(0.54, 20), discMat);
        backDisc.position.set(0, 3.92, -0.115);
        backDisc.rotation.y = Math.PI;
        holder.add(frontDisc, backDisc);
        propGroup.add(holder);
      }
    }

    // Only flags use animated object transforms. Crowd and foliage animate
    // via instances and shader uniforms, leaving the world matrices fixed.
    group.updateMatrixWorld(true);
    group.traverse((part) => {
      if (part.userData.baseRotY !== undefined) return;
      part.matrixAutoUpdate = false;
      part.matrixWorldAutoUpdate = false;
    });
    onPropsLoaded?.(loadedPropKinds);
  };

  void loadPropModels();

  return {
    group,
    get loadedPropKinds() {
      return loadedPropKinds;
    },
    update(elapsedSec) {
      surfaceTextures.shallow_water.offset.y = -elapsedSec * 0.28;
      foliage.updateTime(elapsedSec);
      festival.update(elapsedSec);
    },
    dispose() {
      scene.remove(group);
      Object.values(surfaceTextures).forEach((t) => t.dispose());
      checkerTex.dispose();
      bannerTex.dispose();
      standBannerA.dispose();
      standBannerB.dispose();
      jumbotronTex.dispose();
      distanceDiscTextures.forEach((t) => t.dispose());
      transitionTextures.forEach((t) => t.dispose());
      for (const shadow of shadows) shadow.geometry.dispose();
      shade.dispose();
      stacks?.geometry.dispose();
      stacks?.material.dispose();
      markers?.geometry.dispose();
      markers?.material.dispose();
      markers?.dispose();
      foliage.dispose();
      festival.dispose();
      skirtMat.dispose();
      checkerMat.dispose();
    },
  };
};
