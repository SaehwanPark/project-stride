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

const SKY_FRAG = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vWorldDir;
  void main() {
    vec3 dir = normalize(vWorldDir);
    float h = clamp(dir.y, 0.0, 1.0);

    // Crisp sunlit anime sky palette (Uma Musume coastal summer race feel)
    vec3 horizonColor = vec3(0.84, 0.95, 1.00);
    vec3 warmHaze = vec3(1.00, 0.95, 0.86);
    vec3 midColor = vec3(0.32, 0.70, 0.98);
    vec3 zenithColor = vec3(0.11, 0.39, 0.86);

    vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
    col = mix(col, zenithColor, smoothstep(0.24, 0.88, h));

    // Sunlit warm horizon bloom toward the sun
    float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
    float horizonBand = exp(-h * 7.5);
    col = mix(col, warmHaze, horizonBand * 0.42 * (0.4 + 0.6 * pow(sunDot, 2.0)));

    // Crisp solar glow halo + bright core
    float halo = pow(sunDot, 16.0) * 0.48;
    float tightGlow = pow(sunDot, 160.0) * 0.85;
    float disc = smoothstep(0.9984, 0.9993, sunDot) * 1.35;
    col += vec3(1.0, 0.94, 0.76) * (halo + tightGlow) + vec3(1.0, 0.98, 0.90) * disc;

    // Gentle soft horizon scatter just below y=0
    if (dir.y < 0.0) {
      col = mix(horizonColor, vec3(0.50, 0.78, 0.90), smoothstep(0.0, -0.25, dir.y));
    }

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
    // Gentle rolling swells (plane lies in XY before rotation -PI/2 around X)
    float w1 = sin(p.x * 0.025 + uTime * 1.25) * 0.45;
    float w2 = cos(p.y * 0.032 - uTime * 0.95) * 0.35;
    p.z += w1 + w2;
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  float wavePattern(vec2 p, float t) {
    float w = sin(p.x * 0.14 + t * 1.4) * 0.5 + 0.5;
    w += cos(p.y * 0.18 - t * 1.1 + sin(p.x * 0.06)) * 0.5 + 0.5;
    w += sin((p.x + p.y) * 0.09 + t * 1.9) * 0.5 + 0.5;
    return w / 3.0;
  }

  void main() {
    vec2 wp = vWorldPos.xz;
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float dist = length(cameraPosition - vWorldPos);

    float wA = wavePattern(wp, uTime);
    float wB = wavePattern(wp * 1.85 + vec2(17.3, 9.1), -uTime * 1.2);
    float wave = mix(wA, wB, 0.45);

    // Rich tropical coastal ocean palette
    vec3 deepSea = vec3(0.04, 0.34, 0.62);
    vec3 shallowTurquoise = vec3(0.09, 0.66, 0.78);
    vec3 crestColor = vec3(0.58, 0.90, 0.98);

    float coastal = smoothstep(520.0, 90.0, dist);
    vec3 baseCol = mix(deepSea, shallowTurquoise, coastal * 0.68 + wave * 0.28);
    baseCol = mix(baseCol, crestColor, smoothstep(0.74, 0.92, wave) * 0.42);

    // Perturbed normal for shimmering anime sun glitter path
    vec3 n = normalize(vec3(
      sin(wp.x * 0.24 + uTime * 2.1) * 0.14 + cos(wp.y * 0.19 - uTime * 1.5) * 0.08,
      1.0,
      cos(wp.y * 0.26 - uTime * 1.8) * 0.14 + sin(wp.x * 0.16 + uTime * 1.4) * 0.08
    ));

    // Fresnel sky reflection
    float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.0);
    vec3 skyReflect = vec3(0.74, 0.92, 1.0);
    baseCol = mix(baseCol, skyReflect, fresnel * 0.55);

    // Crisp sun specular sparkle path
    vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
    float specWide = pow(max(dot(n, halfVec), 0.0), 28.0) * 0.45;
    float specSharp = smoothstep(0.965, 0.992, max(dot(n, halfVec), 0.0)) * 0.95;
    baseCol += vec3(1.0, 0.97, 0.86) * (specWide + specSharp);

    // Atmospheric horizon blend
    float fogFactor = smoothstep(420.0, 1280.0, dist);
    baseCol = mix(baseCol, vec3(0.82, 0.94, 1.0), fogFactor * 0.82);

    gl_FragColor = vec4(baseCol, 0.96);
  }
`;

/** Builds billowing layered anime cumulus clouds hovering high around the horizon. */
const buildAnimeClouds = (sunDir: THREE.Vector3): THREE.Group => {
  const clouds = new THREE.Group();
  const rng = createViewRng(4242);

  const puffGeo = new THREE.SphereGeometry(1, 10, 8);
  const brightCloudMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    fog: false,
  });
  const shadeCloudMat = new THREE.MeshBasicMaterial({
    color: 0xdbeafe,
    fog: false,
  });

  const clusterCount = 26;
  for (let i = 0; i < clusterCount; i++) {
    const angle = (i / clusterCount) * Math.PI * 2 + (rng() - 0.5) * 0.22;
    const dist = 560 + rng() * 440;
    const height = 105 + rng() * 145;
    const cluster = new THREE.Group();
    cluster.position.set(Math.cos(angle) * dist, height, Math.sin(angle) * dist);
    cluster.rotation.y = -angle + Math.PI * 0.5;

    const puffs = 4 + Math.floor(rng() * 4);
    for (let j = 0; j < puffs; j++) {
      const sx = 24 + rng() * 34;
      const sy = 12 + rng() * 18;
      const sz = 18 + rng() * 20;
      const px = (j - puffs * 0.5) * 20 + (rng() - 0.5) * 10;
      const py = (j === 1 || j === 2 ? 10 : 0) + (rng() - 0.5) * 8;
      const pz = (rng() - 0.5) * 10;

      // Upper sunlit billow
      const puff = new THREE.Mesh(puffGeo, brightCloudMat);
      puff.position.set(px, py, pz);
      puff.scale.set(sx, sy, sz);
      cluster.add(puff);

      // Soft blue-white lower underside
      const under = new THREE.Mesh(puffGeo, shadeCloudMat);
      under.position.set(px, py - sy * 0.36, pz);
      under.scale.set(sx * 0.96, sy * 0.55, sz * 0.92);
      cluster.add(under);
    }

    // Keep slight extra clearance right in front of the sun disc
    const dirToCloud = cluster.position.clone().normalize();
    if (dirToCloud.dot(sunDir) > 0.92) {
      cluster.position.y += 65;
    }
    clouds.add(cluster);
  }
  return clouds;
};

/** Gentle ambient drifting cherry-blossom petals around the coastal shrine race. */
const buildDriftingPetals = (): {
  mesh: THREE.InstancedMesh;
  update: (elapsedSec: number, focus: THREE.Vector3) => void;
  dispose: () => void;
} => {
  const count = 160;
  const rng = createViewRng(9091);
  const geo = new THREE.PlaneGeometry(0.24, 0.14);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffd1e8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.9,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;

  const offsets = new Float32Array(count * 3);
  const phases = new Float32Array(count * 3);
  const tmpColor = new THREE.Color();
  const palette = [0xffc2dc, 0xffe4f0, 0xfff5f9, 0xfda4c8];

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
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
};

export const createEnvironmentFx = (
  sunDirection: THREE.Vector3,
  isCoastal: boolean,
): EnvironmentFxHandle => {
  const group = new THREE.Group();
  const sunDirNorm = sunDirection.clone().normalize();

  const skyGeo = new THREE.SphereGeometry(1450, 32, 20);
  const skyUniforms = { uSunDir: { value: sunDirNorm } };
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);

  const clouds = buildAnimeClouds(sunDirNorm);
  group.add(clouds);

  let oceanMesh: THREE.Mesh | null = null;
  let oceanMat: THREE.ShaderMaterial | null = null;
  let oceanGeo: THREE.PlaneGeometry | null = null;
  if (isCoastal) {
    oceanGeo = new THREE.PlaneGeometry(2600, 2600, 72, 72);
    oceanMat = new THREE.ShaderMaterial({
      vertexShader: OCEAN_VERT,
      fragmentShader: OCEAN_FRAG,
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

  const petals = buildDriftingPetals();
  group.add(petals.mesh);

  return {
    group,
    update(elapsedSec, cameraPos) {
      skyMesh.position.set(cameraPos.x, 0, cameraPos.z);
      clouds.position.set(cameraPos.x * 0.65, 0, cameraPos.z * 0.65);
      clouds.rotation.y = elapsedSec * 0.004;
      if (oceanMat) {
        oceanMat.uniforms.uTime!.value = elapsedSec;
      }
      petals.update(elapsedSec, cameraPos);
    },
    dispose() {
      skyGeo.dispose();
      skyMat.dispose();
      oceanGeo?.dispose();
      oceanMat?.dispose();
      petals.dispose();
    },
  };
};
