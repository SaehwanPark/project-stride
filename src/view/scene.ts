import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { CameraCutAngle, WorldSnapshot } from '@shared/index';
import type { CompiledTrack } from '@sim/track-math';
import { createCameraRig, type DebugCameraMode } from './camera-rig';
import { createRunnerViewPool } from './runner-view';
import { buildTrackWorld, type BuiltTrackHandle } from './track-builder';
import { createVfxPool } from './vfx-pool';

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
  rebuildTrack(nextTrack: CompiledTrack): void;
  setCameraAngle(angle: DebugCameraMode): void;
  addFreeLookDelta(dx: number): void;
  loadCustomVrm(url: string): Promise<boolean>;
  resize(width: number, height: number): void;
  dispose(): void;
}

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
  scene.background = new THREE.Color(0x74bcf0);
  scene.fog = new THREE.FogExp2(0x9bd4f8, 0.00145);

  // Lightweight procedural IBL so metallic Bob props gleam in coastal sunlight
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const cameraRig = createCameraRig(window.innerWidth / Math.max(1, window.innerHeight));

  const hemi = new THREE.HemisphereLight(0xe6f6ff, 0x2f5a4a, 1.15);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1cc, 1.75);
  sun.position.set(160, 220, -240);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  let trackHandle: BuiltTrackHandle = buildTrackWorld(scene, track);
  const runners = createRunnerViewPool(scene);
  const vfx = createVfxPool(scene);
  const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;

  return {
    renderer,
    scene,
    camera: cameraRig.camera,
    backendName: hasWebGpu ? 'webgl2 (webgpu-ready)' : 'webgl2',
    get currentCameraAngle() {
      return cameraRig.currentAngleName;
    },
    render(snapshot, dt, options) {
      trackHandle.update(snapshot.elapsedSec);
      runners.updateAll(snapshot.runners, dt, snapshot.elapsedSec);
      vfx.consume(snapshot, snapshot.events, dt);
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
    rebuildTrack(nextTrack) {
      trackHandle.dispose();
      trackHandle = buildTrackWorld(scene, nextTrack);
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
      trackHandle.dispose();
      runners.dispose();
      vfx.dispose();
      envTex.dispose();
      renderer.dispose();
    },
  };
};
