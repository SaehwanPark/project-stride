import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MAIN_BRANCH_ID } from '@shared/branded';
import type { PropKind, SurfaceTable, SurfaceType } from '@shared/index';
import {
  sampleTrackAtNormalizedT,
  type CompiledTrack,
  type SplineSample,
} from '@sim/track-math';

const SURFACE_BASE_HEX: SurfaceTable<number> = {
  asphalt: 0x3a4252,
  dirt: 0x9b6e44,
  turf: 0x3c8f4f,
  shallow_water: 0x269bc7,
  stairs: 0xc2b29a,
};

const createTrackTexture = (): THREE.CanvasTexture => {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#e6eaf0';
    ctx.fillRect(0, 0, size, size);

    // Subtle longitudinal grain for hyper-speed optical flow
    ctx.fillStyle = 'rgba(0,0,0,0.06)';
    for (let i = 0; i < 180; i++) {
      const x = ((i * 73) % size);
      const y = ((i * 131) % size);
      ctx.fillRect(x, y, 2, 22);
    }

    // Crisp outer curbs (racing red/white rumble strips)
    for (let y = 0; y < size; y += 32) {
      ctx.fillStyle = (y / 32) % 2 === 0 ? '#ef4444' : '#f8fafc';
      ctx.fillRect(0, y, 12, 32);
      ctx.fillRect(size - 12, y, 12, 32);
    }

    // Center dashed line for lane readability
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    for (let y = 0; y < size; y += 64) {
      ctx.fillRect(size * 0.5 - 3, y + 6, 6, 30);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
};

const buildSurfaceRibbon = (
  samples: readonly SplineSample[],
  material: THREE.Material,
  uvRepeatPerMeter = 0.08,
): THREE.Mesh => {
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const tmpColor = new THREE.Color();

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i]!;
    const hw = (s.width as number) * 0.5;
    positions.push(
      s.position.x - s.right.x * hw,
      s.position.y - s.right.y * hw,
      s.position.z - s.right.z * hw,
      s.position.x + s.right.x * hw,
      s.position.y + s.right.y * hw,
      s.position.z + s.right.z * hw,
    );

    const v = (s.s as number) * uvRepeatPerMeter;
    uvs.push(0, v, 1, v);

    tmpColor.setHex(SURFACE_BASE_HEX[s.surface as SurfaceType]);
    colors.push(tmpColor.r, tmpColor.g, tmpColor.b, tmpColor.r, tmpColor.g, tmpColor.b);

    if (i < samples.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, material);
  mesh.receiveShadow = true;
  return mesh;
};

/** Raised road deck apron + underside skirt so the cliff bridge looks solid from every angle. */
const buildDeckSkirt = (
  samples: readonly SplineSample[],
  material: THREE.Material,
): THREE.Mesh => {
  const positions: number[] = [];
  const indices: number[] = [];
  const depth = 1.65;

  for (let i = 0; i < samples.length; i++) {
    const s = samples[i]!;
    const hw = (s.width as number) * 0.5 + 0.15;
    // Left top, left bottom, right top, right bottom
    positions.push(
      s.position.x - s.right.x * hw,
      s.position.y - s.right.y * hw,
      s.position.z - s.right.z * hw,
      s.position.x - s.right.x * hw,
      s.position.y - s.right.y * hw - depth,
      s.position.z - s.right.z * hw,
      s.position.x + s.right.x * hw,
      s.position.y + s.right.y * hw,
      s.position.z + s.right.z * hw,
      s.position.x + s.right.x * hw,
      s.position.y + s.right.y * hw - depth,
      s.position.z + s.right.z * hw,
    );

    if (i < samples.length - 1) {
      const b = i * 4;
      const n = (i + 1) * 4;
      // Left wall
      indices.push(b, b + 1, n, b + 1, n + 1, n);
      // Right wall
      indices.push(b + 2, n + 2, b + 3, b + 3, n + 2, n + 3);
      // Underside
      indices.push(b + 1, b + 3, n + 1, b + 3, n + 3, n + 1);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return new THREE.Mesh(geom, material);
};

const buildForestTunnel = (track: CompiledTrack, group: THREE.Group): void => {
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.92 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x1b4d2e, roughness: 0.88 });
  const archGeo = new THREE.TorusGeometry(9.2, 2.2, 7, 14, Math.PI);
  const trunkGeo = new THREE.CylinderGeometry(0.45, 0.65, 9, 8);

  for (const tunnel of track.tunnels) {
    const steps = 30;
    for (let i = 0; i <= steps; i++) {
      const t = tunnel.startT + ((tunnel.endT - tunnel.startT) * i) / steps;
      const s = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, t);
      const arch = new THREE.Mesh(archGeo, canopyMat);
      arch.position.set(s.position.x, s.position.y + 0.4, s.position.z);
      arch.rotation.y = Math.atan2(s.forward.x, s.forward.z);
      arch.scale.set(1.06, 1.0, 2.15);
      group.add(arch);

      const hw = (s.width as number) * 0.5 + 1.8;
      for (const side of [-1, 1]) {
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.set(
          s.position.x + s.right.x * side * hw,
          s.position.y + 3.8,
          s.position.z + s.right.z * side * hw,
        );
        group.add(trunk);
      }
    }
  }
};

const buildEnvironment = (track: CompiledTrack, group: THREE.Group): { ocean?: THREE.Mesh } => {
  if (track.biome === 'coastal_shrine') {
    // Sparkling ocean below the elevated coastal cliff bridge
    const oceanGeo = new THREE.PlaneGeometry(2400, 2400, 48, 48);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0e7490,
      roughness: 0.22,
      metalness: 0.35,
      transparent: true,
      opacity: 0.92,
    });
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -4.0;
    group.add(ocean);

    // Coastal island / forest hills flanking the start, tunnel, and shrine areas
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.94 });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
    const hillPlacements: [number, number, number, number, number][] = [
      [-95, 2, -260, 75, 42],
      [-120, 4, -140, 82, 34],
      [-60, 0, -40, 62, 22],
      [340, 2, -220, 74, 34],
      [310, 0, -25, 68, 28],
      [140, -1, 165, 85, 20],
      [-105, -1, 120, 70, 24],
    ];
    for (const [x, y, z, r, h] of hillPlacements) {
      const hill = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), hillMat);
      hill.position.set(x, y + h * 0.38 - 6, z);
      group.add(hill);
    }

    // Coastal cliff outcrops near the ocean bridge
    const cliffPlacements: [number, number, number, number][] = [
      [8, -6, -420, 24],
      [130, -6, -510, 28],
      [280, -6, -460, 26],
      [190, -6, -295, 18],
    ];
    for (const [x, y, z, r] of cliffPlacements) {
      const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat);
      cliff.position.set(x, y, z);
      cliff.scale.set(1.2, 1.35, 1.1);
      group.add(cliff);
    }

    // Radiant coastal sun disc in sky
    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(32, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff3c4 }),
    );
    sunDisc.position.set(360, 210, -780);
    group.add(sunDisc);

    return { ocean };
  }

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1800, 1800),
    new THREE.MeshStandardMaterial({ color: 0x4b7752, roughness: 0.96 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -4.5;
  ground.receiveShadow = true;
  group.add(ground);
  return {};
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

  const trackTex = createTrackTexture();
  const roadMat = new THREE.MeshStandardMaterial({
    map: trackTex,
    vertexColors: true,
    roughness: 0.78,
    side: THREE.DoubleSide,
  });
  const skirtMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.88,
    side: THREE.DoubleSide,
  });

  group.add(buildSurfaceRibbon(track.samples, roadMat));
  group.add(buildDeckSkirt(track.samples, skirtMat));

  for (const branch of track.branchList) {
    group.add(buildSurfaceRibbon(branch.samples, roadMat));
    group.add(buildDeckSkirt(branch.samples, skirtMat));
  }

  // Highlighted water surface shimmer layer on shallow_water segments
  const waterGlowMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const waterSegments = track.samples.filter((s) => s.surface === 'shallow_water');
  if (waterSegments.length > 2) {
    const waterRibbon = buildSurfaceRibbon(waterSegments, waterGlowMat, 0.14);
    waterRibbon.position.y += 0.06;
    group.add(waterRibbon);
  }

  buildForestTunnel(track, group);
  const { ocean } = buildEnvironment(track, group);

  // Subtle decorative guardrails placed along both sides of the main track (pure procedural fallback + Bob upgrade)
  const propGroup = new THREE.Group();
  group.add(propGroup);

  let loadedPropKinds = 0;
  const loader = new GLTFLoader();
  const propKinds: readonly PropKind[] = [
    'start_gate',
    'guardrail',
    'bridge_pillar',
    'torii_gate',
    'grandstand',
    'lantern',
    'stairs_step',
  ];

  const loadPropModels = async (): Promise<void> => {
    const templates = new Map<PropKind, THREE.Group>();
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
                  // Prevent bare metallic Bob presets from rendering black without HDR IBL
                  m.metalness = Math.min(m.metalness, 0.38);
                  m.roughness = Math.max(m.roughness, 0.38);
                }
              }
            }
          });
          templates.set(kind, gltf.scene);
          loadedPropKinds += 1;
        } catch {
          // Graceful fallback if asset isn't served (e.g. partial build)
        }
      }),
    );

    // Place explicit stage props from JSON
    for (const anchor of track.props) {
      const tpl = templates.get(anchor.kind);
      if (!tpl) continue;
      const sample = sampleTrackAtNormalizedT(track, anchor.branchId, anchor.t);
      const clone = tpl.clone(true);
      const sinkY = anchor.kind === 'bridge_pillar' ? -25.8 : 0;
      const mat = createPropPlacementMatrix(
        sample,
        anchor.lateralOffset as number,
        anchor.scale,
        anchor.yawOffset as number,
        sinkY,
      );
      clone.applyMatrix4(mat);
      propGroup.add(clone);
    }

    // Automatically line coastal bridge / elevated sections with Bob guardrails
    const railTpl = templates.get('guardrail');
    if (railTpl) {
      for (let i = 0; i < track.samples.length - 1; i += 4) {
        const s = track.samples[i]!;
        if (s.t < 0.08 || s.t > 0.94) continue;
        // Leave openings at branch forks so shortcuts visually read as open paths
        const nearFork = track.branchList.some(
          (b) => Math.abs(s.t - b.forkT) < 0.035 || Math.abs(s.t - b.mergeT) < 0.035,
        );
        if (nearFork) continue;
        const hw = (s.width as number) * 0.5 + 0.1;
        for (const side of [-1, 1]) {
          const rail = railTpl.clone(true);
          const mat = createPropPlacementMatrix(s, side * hw, 1.0, Math.PI * 0.5, 0);
          rail.applyMatrix4(mat);
          propGroup.add(rail);
        }
      }
    }

    onPropsLoaded?.(loadedPropKinds);
  };

  void loadPropModels();

  return {
    group,
    get loadedPropKinds() {
      return loadedPropKinds;
    },
    update(elapsedSec) {
      if (ocean) {
        ocean.position.y = -4.0 + Math.sin(elapsedSec * 1.1) * 0.28;
      }
    },
    dispose() {
      scene.remove(group);
      trackTex.dispose();
      roadMat.dispose();
      skirtMat.dispose();
      waterGlowMat.dispose();
    },
  };
};
