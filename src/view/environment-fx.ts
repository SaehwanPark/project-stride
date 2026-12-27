import type { StageDefinition } from '@shared/index';
import { createSky } from './sky';
import { buildDriftingPetals } from './petals';
import { disposeScenery } from './static-scenery';
import * as THREE from 'three';

export interface EnvironmentFxHandle {
  readonly group: THREE.Group;
  update(elapsedSec: number, cameraPos: THREE.Vector3): void;
  dispose(): void;
}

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

    // Atmospheric horizon blend matching the sky gradient
    float fogFactor = smoothstep(460.0, 1280.0, dist);
    baseCol = mix(baseCol, horizon, fogFactor * 0.86);

    gl_FragColor = vec4(baseCol, 0.98);
  }
`;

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

export const createEnvironmentFx = (
  sunDirection: THREE.Vector3,
  biome: StageDefinition['biome'],
): EnvironmentFxHandle => {
  const group = new THREE.Group();
  const dusk = biome === 'sunset_harbor';
  const sunDirNorm = sunDirection.clone().normalize();

  const sky = createSky(sunDirNorm, dusk);
  group.add(sky.mesh);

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
      sky.update(elapsedSec, cameraPos);
      if (oceanMat) {
        oceanMat.uniforms.uTime!.value = elapsedSec;
      }
      sailboats?.update(elapsedSec);
      petals?.update(elapsedSec, cameraPos);
    },
    dispose() {
      sky.dispose();
      disposeScenery(group);
    },
  };
};
