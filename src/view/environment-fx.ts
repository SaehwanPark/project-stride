import type { StageDefinition } from '@shared/index';
import { disposeScenery } from './static-scenery';
import * as THREE from 'three';
import { createViewRng } from './toon-utils';

export interface EnvironmentFxHandle {
  readonly group: THREE.Group;
  update(elapsedSec: number, cameraPos: THREE.Vector3): void;
  dispose(): void;
}

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// Outputs TRUE LINEAR colors so EffectComposer + OutputPass encodes crisp sRGB without milky washout!
const SKY_FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vWorldDir;

  vec3 toLin(vec3 srgb) {
    return pow(max(srgb, vec3(0.0)), vec3(2.2));
  }

  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    #ifdef DUSK
    float sunlight = max(0.0, dot(dir, uSunDir));
    vec3 peach = mix(vec3(1.,.61,.55), vec3(1.,.82,.45), sunlight * sunlight);
    vec3 dusk = mix(peach, vec3(.98,.46,.53), smoothstep(.015,.18,h));
    dusk = mix(dusk, vec3(.43,.34,.70), smoothstep(.12,.42,h));
    dusk = mix(dusk, vec3(.09,.15,.43), smoothstep(.34,.8,h));
    vec3 col = toLin(dusk);
    col += vec3(1.,.37,.11) * (.24 * pow(sunlight, 14.) + .62 * pow(sunlight, 85.));
    col += vec3(2.,1.48,.58) * smoothstep(.9977,.99798,sunlight);
    #else
    // Vivid Uma Musume / Shinkai summer racing sky (defined in sRGB, converted to linear!)
    vec3 horizonColor = toLin(vec3(0.72, 0.91, 1.00));
    vec3 warmHaze = toLin(vec3(1.00, 0.94, 0.80));
    vec3 midColor = toLin(vec3(0.18, 0.62, 0.98));
    vec3 zenithColor = toLin(vec3(0.05, 0.31, 0.82));

    vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.30, h));
    col = mix(col, zenithColor, smoothstep(0.24, 0.88, h));

    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float horizonBand = exp(-h * 8.0);
    col = mix(col, warmHaze, horizonBand * 0.48 * (0.35 + 0.65 * pow(sunDot, 2.0)));

    // Crisp solar halo + HDR disc (exceeds bloom threshold 1.18 so only the sun gently blooms!)
    float halo = pow(sunDot, 22.0) * 0.36;
    float tightGlow = pow(sunDot, 180.0) * 0.92;
    float disc = smoothstep(0.9985, 0.9993, sunDot) * 2.1;
    col += toLin(vec3(1.0, 0.93, 0.72)) * (halo + tightGlow) + vec3(1.95, 1.88, 1.65) * disc;

    if (dir.y < 0.0) {
      col = mix(horizonColor, toLin(vec3(0.32, 0.70, 0.88)), smoothstep(0.0, -0.25, dir.y));
    }

    #endif
    gl_FragColor = vec4(col, 1.0);
  }
`;

const CLOUD_VERT = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// Crisp Shinkai-style anime cumulus shader (warm sunlit cream crests + vibrant azure bellies!)
const CLOUD_FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vNormal;
  varying vec3 vWorldPos;

  vec3 toLin(vec3 srgb) {
    return pow(max(srgb, vec3(0.0)), vec3(2.2));
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 L = normalize(uSunDir);
    float ndl = dot(N, L) * 0.5 + 0.5;
    float topGrad = smoothstep(-0.35, 0.65, N.y);
    float shadeMix = smoothstep(0.28, 0.72, ndl * 0.58 + topGrad * 0.42);

    vec3 deepShadow = toLin(vec3(0.56, 0.76, 0.96));
    vec3 midShade = toLin(vec3(0.81, 0.90, 0.99));
    vec3 litWhite = toLin(vec3(1.00, 0.995, 0.98));

    #ifdef DUSK
      deepShadow = toLin(vec3(.40,.29,.58));
      midShade = toLin(vec3(.89,.48,.58));
      litWhite = toLin(vec3(1.,.75,.47));
    #endif
    vec3 col = mix(deepShadow, midShade, smoothstep(0.0, 0.48, shadeMix));
    col = mix(col, litWhite, smoothstep(0.38, 0.78, shadeMix));

    // Soft silver-lining rim toward sun
    float rim = pow(max(0.0, dot(N, L)), 3.0) * 0.14;
    col += toLin(vec3(1.0, 0.97, 0.9)) * rim;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const OCEAN_VERT = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float w1 = sin(p.x * 0.025 + uTime * 1.2) * 0.42;
    float w2 = cos(p.y * 0.031 - uTime * 0.92) * 0.34;
    p.z += w1 + w2;
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// True linear-space tropical coastal ocean with elongated crisp sun sparkle glints (NO polka dots!)
const OCEAN_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  vec3 toLin(vec3 srgb) {
    return pow(max(srgb, vec3(0.0)), vec3(2.2));
  }

  float waveStripes(vec2 p, float t) {
    float a = sin(p.y * 0.22 + t * 1.6 + sin(p.x * 0.07 + t * 0.5) * 1.4) * 0.5 + 0.5;
    float b = sin((p.y * 0.48 - p.x * 0.11) - t * 2.1 + cos(p.x * 0.14)) * 0.5 + 0.5;
    float c = sin(p.x * 0.16 + p.y * 0.35 + t * 1.3) * 0.5 + 0.5;
    return a * 0.46 + b * 0.36 + c * 0.18;
  }

  void main() {
    vec2 wp = vWorldPos.xz;
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float dist = length(cameraPosition - vWorldPos);

    float wave = waveStripes(wp, uTime);
    float fineWave = waveStripes(wp * 2.7 + vec2(11.4, 5.7), -uTime * 1.35);

    vec3 deepSea = toLin(vec3(0.02, 0.28, 0.62));
    vec3 midSapphire = toLin(vec3(0.04, 0.52, 0.80));
    vec3 shallowTurquoise = toLin(vec3(0.08, 0.74, 0.84));
    vec3 crestFoam = toLin(vec3(0.84, 0.96, 1.00));

    #ifdef DUSK
      deepSea = toLin(vec3(.09,.11,.32));
      midSapphire = toLin(vec3(.13,.28,.52));
      shallowTurquoise = toLin(vec3(.35,.47,.69));
      crestFoam = toLin(vec3(1.,.80,.65));
    #endif
    float coastal = 1. - smoothstep(75.0, 560.0, dist);
    vec3 baseCol = mix(deepSea, midSapphire, coastal * 0.65 + wave * 0.35);
    baseCol = mix(baseCol, shallowTurquoise, smoothstep(0.38, 0.82, coastal * 0.7 + fineWave * 0.3) * 0.52);

    // Subtle crisp stylized wave crest lines (never giant blurry dots!)
    float foamLine = smoothstep(0.84, 0.93, wave * 0.65 + fineWave * 0.35);
    baseCol = mix(baseCol, crestFoam, foamLine * 0.42);

    vec3 n = normalize(vec3(
      sin(wp.x * 0.32 + uTime * 2.2) * 0.08,
      1.0,
      cos(wp.y * 0.42 - uTime * 2.0) * 0.14
    ));

    // Sky reflection fresnel
    float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.4);
    #ifdef DUSK
      vec3 horizon = toLin(vec3(.98,.47,.47));
      baseCol = mix(baseCol, horizon, fresnel * (.31 + .28 * wave));
    #else
      vec3 horizon = toLin(vec3(.72,.91,1.));
      baseCol = mix(baseCol, toLin(vec3(0.58, 0.84, 1.00)), fresnel * 0.46);
    #endif

    // Delicate elongated anime sun sparkle path
    vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
    float ndh = max(dot(n, halfVec), 0.0);
    float glintMask = smoothstep(0.68, 0.92, sin(wp.x * 0.72 + wp.y * 1.9 + uTime * 3.8) * 0.5 + 0.5);
    float specPath = pow(ndh, 52.0) * 0.65 + smoothstep(0.975, 0.996, ndh) * glintMask * 1.35;
    #ifdef DUSK
      float blaze = max(dot(normalize(-viewDir.xz), normalize(uSunDir.xz)), 0.);
      float stripe = smoothstep(.45,.77, wave * .6 + fineWave * .4);
      baseCol += vec3(1.,.39,.09) * (pow(blaze, 28.) * .23 + pow(blaze, 135.) * stripe * 1.6);
      baseCol += vec3(1.,.73,.34) * specPath;
    #else
      baseCol += toLin(vec3(1.0, 0.97, 0.86)) * specPath;
    #endif

    // Atmospheric horizon blend matching SKY_FRAG horizon color
    float fogFactor = smoothstep(460.0, 1280.0, dist);
    baseCol = mix(baseCol, horizon, fogFactor * 0.86);

    gl_FragColor = vec4(baseCol, 0.98);
  }
`;

/** Builds towering Shinkai-style summer cumulus cloud banks framing the horizon! */
const buildAnimeClouds = (sunDir: THREE.Vector3, dusk: boolean): THREE.Group => {
  const clouds = new THREE.Group();
  const rng = createViewRng(4242);

  const puffGeo = new THREE.SphereGeometry(1, 14, 12);
  const cloudMat = new THREE.ShaderMaterial({
    vertexShader: CLOUD_VERT,
    fragmentShader: CLOUD_FRAG,
    defines: dusk ? { DUSK: 1 } : {},
    uniforms: { uSunDir: { value: sunDir.clone().normalize() } },
    fog: false,
  });

  const clusterCount = 24;
  for (let i = 0; i < clusterCount; i++) {
    const angle = (i / clusterCount) * Math.PI * 2 + (rng() - 0.5) * 0.2;
    const dist = 590 + rng() * 420;
    const height = 88 + rng() * 140;
    const cluster = new THREE.Group();
    cluster.position.set(Math.cos(angle) * dist, height, Math.sin(angle) * dist);
    cluster.rotation.y = -angle + Math.PI * 0.5;

    const puffs = 5 + Math.floor(rng() * 4);
    for (let j = 0; j < puffs; j++) {
      const centerFactor = 1 - Math.abs(j / (puffs - 1) - 0.5) * 1.65;
      const sx = 28 + rng() * 34;
      const sy = 18 + centerFactor * 28 + rng() * 16;
      const sz = 20 + rng() * 20;
      const px = (j - (puffs - 1) * 0.5) * 26 + (rng() - 0.5) * 10;
      const py = centerFactor * 24 + (rng() - 0.5) * 8;
      const pz = (rng() - 0.5) * 10;

      const puff = new THREE.Mesh(puffGeo, cloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(sx, sy, sz);
      if (dusk) puff.scale.multiply(new THREE.Vector3(1.6, 0.46, 1));
      cluster.add(puff);
    }

    // Keep clean sky margin in front of sun disc
    const dirToCloud = cluster.position.clone().normalize();
    if (dirToCloud.dot(sunDir) > 0.91) {
      cluster.position.y += 75;
    }
    clouds.add(cluster);
  }
  return clouds;
};

/** Gentle ambient coastal sailboats gliding on the turquoise bay. */
const buildCoastalSailboats = (): {
  group: THREE.Group;
  update: (elapsedSec: number) => void;
} => {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshToonMaterial({ color: 0xfdfdfd });
  const trimMat = new THREE.MeshToonMaterial({ color: 0x0284c7 });
  const sailPalette = [0xffffff, 0xfef3c7, 0xfee2e2];

  const boats: { pivot: THREE.Group; baseY: number; phase: number }[] = [];
  const placements: readonly [number, number, number, number][] = [
    [-210, -280, 1.4, 0.8],
    [130, -340, 1.3, 2.2],
    [410, -140, 1.6, 3.8],
    [420, -380, 1.5, 1.4],
    [-160, 20, 1.25, 0.4],
    [220, 240, 1.5, 2.9],
  ];

  placements.forEach(([x, z, scale, yaw], idx) => {
    const boat = new THREE.Group();
    boat.position.set(x, -3.1, z);
    boat.rotation.y = yaw;
    boat.scale.setScalar(scale);

    const hull = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.5, 8.8), hullMat);
    hull.position.y = 0.6;
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.35, 8.9), trimMat);
    stripe.position.y = 0.95;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 12.5, 8), hullMat);
    mast.position.set(0, 7.2, 0.2);

    const sailMat = new THREE.MeshToonMaterial({
      color: sailPalette[idx % sailPalette.length]!,
      side: THREE.DoubleSide,
    });
    const mainSail = new THREE.Mesh(new THREE.ConeGeometry(3.8, 10.2, 3), sailMat);
    mainSail.scale.set(0.12, 1, 1);
    mainSail.position.set(0, 7.4, -1.6);

    const jibSail = new THREE.Mesh(new THREE.ConeGeometry(2.6, 8.2, 3), sailMat);
    jibSail.scale.set(0.12, 1, 1);
    jibSail.position.set(0, 6.4, 2.2);

    boat.add(hull, stripe, mast, mainSail, jibSail);
    group.add(boat);
    boats.push({ pivot: boat, baseY: -3.1, phase: idx * 1.3 });
  });

  return {
    group,
    update(elapsedSec) {
      for (const b of boats) {
        b.pivot.position.y = b.baseY + Math.sin(elapsedSec * 1.4 + b.phase) * 0.28;
        b.pivot.rotation.z = Math.sin(elapsedSec * 1.1 + b.phase) * 0.05;
      }
    },
  };
};

/** Gentle ambient drifting cherry-blossom petals around the coastal shrine race. */
const buildDriftingPetals = (): {
  mesh: THREE.InstancedMesh;
  update: (elapsedSec: number, focus: THREE.Vector3) => void;
} => {
  const count = 160;
  const rng = createViewRng(9091);
  const geo = new THREE.PlaneGeometry(0.24, 0.14);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffcce4,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    transparent: true,
    opacity: 0.92,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const offsets = new Float32Array(count * 3);
  const phases = new Float32Array(count * 3);
  const tmpColor = new THREE.Color();
  const palette = [0xffb7d5, 0xffe0ee, 0xfff0f6, 0xfb8fbe];

  for (let i = 0; i < count; i++) {
    offsets[i * 3] = (rng() - 0.5) * 60;
    offsets[i * 3 + 1] = rng() * 18;
    offsets[i * 3 + 2] = (rng() - 0.5) * 60;
    phases[i * 3] = rng() * Math.PI * 2;
    phases[i * 3 + 1] = 0.6 + rng() * 1.4;
    phases[i * 3 + 2] = 0.6 + rng() * 0.7;
    tmpColor.setHex(palette[i % palette.length]!);
    mesh.setColorAt(i, tmpColor);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  const scratchPos = new THREE.Vector3();
  const scratchQuat = new THREE.Quaternion();
  const scratchEuler = new THREE.Euler();
  const scratchScale = new THREE.Vector3();
  const scratchMat = new THREE.Matrix4();

  return {
    mesh,
    update(elapsedSec, focus) {
      for (let i = 0; i < count; i++) {
        const ph = phases[i * 3]!;
        const spd = phases[i * 3 + 1]!;
        const scl = phases[i * 3 + 2]!;
        const ox = offsets[i * 3]! + Math.sin(elapsedSec * 0.9 + ph) * 3.2;
        const oz = offsets[i * 3 + 2]! + Math.cos(elapsedSec * 0.7 + ph) * 3.2;
        const yWrap = ((offsets[i * 3 + 1]! - elapsedSec * spd * 1.6) % 18 + 18) % 18;

        scratchPos.set(focus.x + ox, Math.max(0.4, focus.y - 3 + yWrap), focus.z + oz);
        scratchEuler.set(elapsedSec * 2.1 + ph, elapsedSec * 1.7 + ph, elapsedSec * 1.3);
        scratchQuat.setFromEuler(scratchEuler);
        scratchScale.set(scl, scl, scl);
        scratchMat.compose(scratchPos, scratchQuat, scratchScale);
        mesh.setMatrixAt(i, scratchMat);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
};

export const createEnvironmentFx = (
  sunDirection: THREE.Vector3,
  biome: StageDefinition['biome'],
): EnvironmentFxHandle => {
  const group = new THREE.Group();
  const dusk = biome === 'sunset_harbor';
  const sunDirNorm = dusk
    ? new THREE.Vector3(-1, 0.14, -0.1).normalize()
    : sunDirection.clone().normalize();

  const skyGeo = new THREE.SphereGeometry(1450, 32, 20);
  const skyUniforms = { uSunDir: { value: sunDirNorm } };
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    defines: dusk ? { DUSK: 1 } : {},
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);

  const clouds = buildAnimeClouds(sunDirNorm, dusk);
  group.add(clouds);

  let oceanMesh: THREE.Mesh | null = null;
  let oceanMat: THREE.ShaderMaterial | null = null;
  let oceanGeo: THREE.PlaneGeometry | null = null;
  let sailboats: ReturnType<typeof buildCoastalSailboats> | null = null;
  if (biome !== 'test_oval') {
    oceanGeo = new THREE.PlaneGeometry(2600, 2600, 72, 72);
    oceanMat = new THREE.ShaderMaterial({
      vertexShader: OCEAN_VERT,
      fragmentShader: OCEAN_FRAG,
      defines: dusk ? { DUSK: 1 } : {},
      uniforms: {
        uTime: { value: 0 },
        uSunDir: { value: sunDirNorm },
      },
      transparent: true,
    });
    oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.y = -3.8;
    group.add(oceanMesh);

  }
  if (!dusk && oceanMesh) {
    sailboats = buildCoastalSailboats();
    group.add(sailboats.group);
  }

  const petals = dusk ? null : buildDriftingPetals();
  if (petals) group.add(petals.mesh);

  return {
    group,
    update(elapsedSec, cameraPos) {
      skyMesh.position.set(cameraPos.x, 0, cameraPos.z);
      clouds.position.set(cameraPos.x * 0.65, 0, cameraPos.z * 0.65);
      clouds.rotation.y = elapsedSec * 0.004;
      if (oceanMat) {
        oceanMat.uniforms.uTime!.value = elapsedSec;
      }
      sailboats?.update(elapsedSec);
      petals?.update(elapsedSec, cameraPos);
    },
    dispose() {
      disposeScenery(group);
    },
  };
};
