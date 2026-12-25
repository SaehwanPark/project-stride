import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { CameraCutAngle, WorldSnapshot } from '@shared/index';
import type { CompiledTrack } from '@sim/track-math';
import { createCameraRig, type DebugCameraMode } from './camera-rig';
import { createEnvironmentFx, type EnvironmentFxHandle } from './environment-fx';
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
      overrideCameraMode?: DebugCameraMode | null;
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
  onPropsLoaded?: (count: number) => void,
): BasicSceneHandle => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x52a8f2);
  scene.fog = new THREE.FogExp2(0xc7e7ff, 0.0009);

  // Subtle IBL so metallic Bob props and shallow water catch realistic coastal sky highlights
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const cameraRig = createCameraRig(window.innerWidth / Math.max(1, window.innerHeight));

  // Sunlit anime key/fill/rim lighting rig
  const sunDirection = new THREE.Vector3(0.46, 0.34, -0.82).normalize();
  const hemi = new THREE.HemisphereLight(0xf0f8ff, 0x3b6e5c, 1.25);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff3d1, 2.05);
  sun.position.set(160, 220, -240);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 220;
  const shadowSpan = 34;
  sun.shadow.camera.left = -shadowSpan;
  sun.shadow.camera.right = shadowSpan;
  sun.shadow.camera.top = shadowSpan;
  sun.shadow.camera.bottom = -shadowSpan;
  sun.shadow.bias = -0.0006;
  scene.add(sun);
  scene.add(sun.target);

  // Subtle cool anime rim backlight separates silhouettes cleanly from sky & road
  const rimLight = new THREE.DirectionalLight(0xbbe6ff, 0.65);
  rimLight.position.set(-120, 80, 140);
  scene.add(rimLight);

  let envFx: EnvironmentFxHandle = createEnvironmentFx(
    sunDirection,
    track.biome === 'coastal_shrine',
  );
  scene.add(envFx.group);

  let trackHandle: BuiltTrackHandle = buildTrackWorld(scene, track, onPropsLoaded);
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
        // Keep the crisp directional shadow frustum locked onto the active runner across the entire 1,400m course!
        sun.position.set(
          focus.worldPos.x + 56,
          focus.worldPos.y + 72,
          focus.worldPos.z - 64,
        );
        sun.target.position.set(focus.worldPos.x, focus.worldPos.y, focus.worldPos.z);

        const prevMode = cameraRig.currentAngleName;
        if (options?.overrideCameraMode) {
          cameraRig.setMode(options.overrideCameraMode);
        }
        cameraRig.update(
          focus,
          dt,
          snapshot.elapsedSec,
          options?.broadcastAngle ?? null,
          options?.snapCamera ?? false,
        );
        if (options?.overrideCameraMode && prevMode !== options.overrideCameraMode) {
          // Restore next frame when caller passes explicit override
        }
      }

      envFx.update(snapshot.elapsedSec, cameraRig.camera.position);
      renderer.render(scene, cameraRig.camera);
    },
    rebuildTrack(nextTrack) {
      trackHandle.dispose();
      scene.remove(envFx.group);
      envFx.dispose();
      envFx = createEnvironmentFx(sunDirection, nextTrack.biome === 'coastal_shrine');
      scene.add(envFx.group);
      trackHandle = buildTrackWorld(scene, nextTrack, onPropsLoaded);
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
      envFx.dispose();
      runners.dispose();
      vfx.dispose();
      envTex.dispose();
      renderer.dispose();
    },
  };
};
