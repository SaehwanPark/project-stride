import * as THREE from 'three';
import type { CameraCutAngle, SurfaceTable, SurfaceType, WorldSnapshot } from '@shared/index';
import type { CompiledTrack, SplineSample } from '@sim/track-math';
import { createCameraRig, type DebugCameraMode } from './camera-rig';
import { createRunnerViewPool } from './runner-view';

const SURFACE_COLORS: SurfaceTable<number> = {
  asphalt: 0x353c49,
  dirt: 0x9c6d44,
  turf: 0x3b8a4b,
  shallow_water: 0x269bc7,
  stairs: 0xb99a74,
};

export interface BasicSceneHandle {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly backendName: string;
  readonly currentCameraAngle: string;
  render(
    snapshot: WorldSnapshot,
    dt: number,
    options?: {
      broadcastAngle?: CameraCutAngle | null;
      focusRunnerId?: string | null;
      snapCamera?: boolean;
      ghostPos?: { x: number; y: number; z: number } | null;
      ghostYaw?: number;
      ghostPhase?: number;
    },
  ): void;
  setCameraAngle(angle: DebugCameraMode): void;
  addFreeLookDelta(dx: number): void;
  loadCustomVrm(url: string): Promise<boolean>;
  resize(width: number, height: number): void;
  dispose(): void;
}

const buildRibbonMesh = (
  samples: readonly SplineSample[],
  material: THREE.Material,
): THREE.Mesh => {
  const positions: number[] = [];
  const colors: number[] = [];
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

    tmpColor.setHex(SURFACE_COLORS[s.surface as SurfaceType]);
    colors.push(tmpColor.r, tmpColor.g, tmpColor.b, tmpColor.r, tmpColor.g, tmpColor.b);

    if (i < samples.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, material);
  mesh.receiveShadow = true;
  return mesh;
};

export const createBasicScene = (
  canvas: HTMLCanvasElement,
  track: CompiledTrack,
): BasicSceneHandle => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x88c9f2);
  scene.fog = new THREE.Fog(0x9bd2f5, 160, 680);

  const cameraRig = createCameraRig(window.innerWidth / Math.max(1, window.innerHeight));

  const hemi = new THREE.HemisphereLight(0xdff4ff, 0x3b5336, 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4d6, 1.6);
  sun.position.set(120, 180, -80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1800, 1800),
    new THREE.MeshStandardMaterial({ color: 0x4b7752, roughness: 0.96 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -4.5;
  ground.receiveShadow = true;
  scene.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.84,
    side: THREE.DoubleSide,
  });
  scene.add(buildRibbonMesh(track.samples, roadMat));
  for (const b of track.branchList) {
    scene.add(buildRibbonMesh(b.samples, roadMat));
  }

  const runners = createRunnerViewPool(scene);

  return {
    renderer,
    scene,
    camera: cameraRig.camera,
    backendName: 'webgl2',
    get currentCameraAngle() {
      return cameraRig.currentAngleName;
    },
    render(snapshot, dt, options) {
      runners.updateAll(snapshot.runners, dt, snapshot.elapsedSec);
      if (options?.ghostPos) {
        runners.updateGhost(options.ghostPos, options.ghostYaw ?? 0, options.ghostPhase ?? 0);
      } else {
        runners.updateGhost(null, 0, 0);
      }

      const focus =
        (options?.focusRunnerId
          ? snapshot.runners.find((r) => r.id === options.focusRunnerId)
          : undefined) ??
        snapshot.runners.find((r) => r.isPlayer) ??
        snapshot.runners[0];

      if (focus) {
        cameraRig.update(
          focus,
          dt,
          snapshot.elapsedSec,
          options?.broadcastAngle ?? null,
          options?.snapCamera ?? false,
        );
      }
      renderer.render(scene, cameraRig.camera);
    },
    setCameraAngle(angle) {
      cameraRig.setMode(angle);
    },
    addFreeLookDelta(dx) {
      cameraRig.addFreeLookDelta(dx);
    },
    loadCustomVrm(url) {
      return runners.loadCustomVrm(url);
    },
    resize(width, height) {
      cameraRig.resize(width, height);
      renderer.setSize(width, height, false);
    },
    dispose() {
      runners.dispose();
      roadMat.dispose();
      renderer.dispose();
    },
  };
};
