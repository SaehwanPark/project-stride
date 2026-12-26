import type { Cast } from './athlete';
import { createRunOut } from './run-out';
import { sceneryAt } from './scenery';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import type { CameraCutAngle, WorldSnapshot } from '@shared/index';
import { sampleTrackAt, type CompiledTrack } from '@sim/track-math';
import { createCameraRig, type DebugCameraMode } from './camera-rig';
import { createEnvironmentFx, type EnvironmentFxHandle } from './environment-fx';
import { athleteSky } from './athlete-paint';
import { updateSharedMToonLighting } from './mtoon-materials';
import { createCinematicPostFx } from './postfx-pass';
import {
  createRunnerViewPool,
  type DebugPoseOverride,
  type RunnerVisualMetrics,
} from './runner-view';
import { buildTrackWorld, type BuiltTrackHandle } from './track-builder';
import { createVfxPool } from './vfx-pool';

const lightBand = (progress: number, lo: number, hi: number) =>
  THREE.MathUtils.smoothstep(progress, lo, lo + 0.024) *
  (1 - THREE.MathUtils.smoothstep(progress, hi - 0.024, hi));

export interface SceneVisualTelemetry {
  readonly runner: RunnerVisualMetrics | null;
  readonly screenFrameBottomPct: number;
  readonly screenFrameTopPct: number;
  readonly screenHeightPct: number;
  readonly cameraSwingYawDeg: number;
}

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
      shotAge?: number;
      overrideCameraMode?: DebugCameraMode | null;
      focusRunnerId?: string | null;
      rivalId?: string | null;
      reducedMotion?: boolean;
      preparing?: boolean;
      coastSeconds?: number;
      snapCamera?: boolean;
      ghostPos?: { x: number; y: number; z: number } | null;
      ghostYaw?: number;
      ghostPhase?: number;
      poseOverride?: DebugPoseOverride | null;
    },
  ): void;
  getVisualTelemetry(runnerId?: string): SceneVisualTelemetry;
  spawnTestFootstepVfx(runnerId: string, foot: 'left' | 'right', surface: WorldSnapshot['runners'][number]['surface']): void;
  resetEffects(): void;
  rebuildTrack(nextTrack: CompiledTrack): void;
  setCameraAngle(angle: DebugCameraMode): void;
  addFreeLookDelta(dx: number): void;
  loadCustomVrm(url: string): Promise<boolean>;
  loadCustomMotion(url: string): Promise<boolean>;
  readonly loadedVrmCount: number;
  resize(width: number, height: number): void;
  dispose(): void;
}

export const createBasicScene = (
  canvas: HTMLCanvasElement,
  track: CompiledTrack,
  onPropsLoaded: (count: number) => void,
  cast: string,
  performers: Cast | null,
): BasicSceneHandle => {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  // Neutral crisp anime tone mapping preserves pure whites & rich saturated turf/sky/silks!
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 0.91;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  const cameraRig = createCameraRig(window.innerWidth, window.innerHeight);

  // Clear sunlit front-diagonal key (~40° elevation) + cool backlight rim light (spec §2.2!)
  const sunDirection = new THREE.Vector3(0.48, 0.68, -0.55).normalize();
  const rimDirection = new THREE.Vector3(-0.56, 0.42, 0.71).normalize();
  updateSharedMToonLighting(sunDirection, rimDirection);

  const hemi = new THREE.HemisphereLight(0xbde4ff, 0x2f6b42, 0.88);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1d2, 2.25);
  sun.position.set(160, 220, -200);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 220;
  const shadowSpan = 32;
  sun.shadow.camera.left = -shadowSpan;
  sun.shadow.camera.right = shadowSpan;
  sun.shadow.camera.top = shadowSpan;
  sun.shadow.camera.bottom = -shadowSpan;
  sun.shadow.bias = -0.00045;
  scene.add(sun);
  scene.add(sun.target);

  // Runner-tracking crisp cool backlight rim light for dramatic Uma Musume silhouette pop
  const rimLight = new THREE.DirectionalLight(0x7fd8ff, 1.38);
  rimLight.position.set(-120, 80, 140);
  scene.add(rimLight);
  scene.add(rimLight.target);

  // High-threshold selective HDR bloom (ONLY sun disc, lanterns & Zone energy glow — NO white haze!)
  // Resolve thin lashes and facial line work before the depth-of-field pass.
  // Native high-DPI views already have enough coverage.
  const sceneRatio = (width: number, height: number): number => {
    const native = renderer.getPixelRatio();
    if (cast !== 'atelier') return native;
    return Math.max(native, Math.min(2, 2560 / width, 1440 / height));
  };
  const pixelRatio = sceneRatio(window.innerWidth, window.innerHeight);
  const postFx = createCinematicPostFx(
    window.innerWidth * pixelRatio,
    window.innerHeight * pixelRatio,
  );
  const composer = new EffectComposer(renderer);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.075,
    0.28,
    1.18,
  );
  const outputPass = new OutputPass();
  composer.addPass(bloomPass);
  composer.addPass(outputPass);

  const createSky = (course: CompiledTrack): EnvironmentFxHandle => {
    const dusk = course.biome === 'sunset_harbor';
    scene.background = new THREE.Color(dusk ? 0xfa9b76 : 0x288ef5);
    scene.fog = new THREE.FogExp2(dusk ? 0xf9ac90 : 0x9bd4ff, dusk ? 0.00163 : 0.00052);
    sun.color.setHex(dusk ? 0xffc48e : 0xfff1d2);
    hemi.color.setHex(dusk ? 0xffd4e5 : 0xbde4ff);
    hemi.groundColor.setHex(dusk ? 0x7472ad : 0x2f6b42);
    rimLight.color.setHex(dusk ? 0xffac70 : 0x7fd8ff);
    return createEnvironmentFx(sunDirection, course.biome);
  };
  let envFx = createSky(track);
  scene.add(envFx.group);

  let runOut = createRunOut(track);
  let trackHandle: BuiltTrackHandle = buildTrackWorld(scene, track, onPropsLoaded);
  const vfx = createVfxPool(scene);
  // Compile the hidden PB, first ripple and distant surfaces against the
  // race HDR target now, before they can stall one frame of a crossing.
  const warmTrack = (group: THREE.Object3D) => {
    renderer.setRenderTarget(postFx.sceneTarget);
    renderer.compile(group, cameraRig.camera, scene);
    renderer.setRenderTarget(null);
  };
  const runners = createRunnerViewPool(scene, () => track, onPropsLoaded, warmTrack, cast, performers);
  warmTrack(scene);
  const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;

  // Pre-allocated scratch vectors (zero hot-loop allocations!)
  const frustum = new THREE.Frustum();
  const pbBounds = new THREE.Sphere(new THREE.Vector3(), 1.65);
  const projection = new THREE.Matrix4();
  const scratchFootBound = new THREE.Vector3();
  const scratchHeadBound = new THREE.Vector3();
  const scratchFootNdc = new THREE.Vector3();
  const scratchHeadNdc = new THREE.Vector3();
  const scratchKeyDir = new THREE.Vector3();
  const scratchRimDir = new THREE.Vector3();
  const scratchVfxFoot = new THREE.Vector3();
  const scratchFocusPos = new THREE.Vector3();

  let lastFocusId = 'player';

  return {
    renderer,
    scene,
    camera: cameraRig.camera,
    backendName: hasWebGpu ? 'webgl2 (webgpu-ready)' : 'webgl2',
    get currentCameraAngle() {
      return cameraRig.currentAngleName;
    },
    render(snapshot, dt, options) {
      snapshot = runOut(snapshot, options?.coastSeconds ?? 0);
      trackHandle.update(snapshot);
      const focus =
        (options?.focusRunnerId
          ? snapshot.runners.find((r) => r.id === options.focusRunnerId)
          : undefined) ??
        snapshot.runners.find((r) => r.isPlayer) ??
        snapshot.runners[0];

      if (focus) {
        lastFocusId = focus.id;

        const light = options?.poseOverride?.lighting;
        const progress = focus.progress01;
        const place = sceneryAt(track, focus);
        const forest = light ? Number(light === 'forest') : place.forest;
        const coast = light ? Number(light === 'coast') : place.coast;
        const back = light ? Number(light === 'backlight') : lightBand(progress, 0.79, 0.91);
        athleteSky.set(forest, coast, back, Number(track.biome === 'sunset_harbor'));
        sun.intensity = 1.98 - 0.86 * forest + 0.11 * coast;
        hemi.intensity = 1.02 + 0.18 * coast + 0.22 * back;
        rimLight.intensity = 0.94 + 0.15 * forest + 0.23 * back;
        const facing = 0.6 - 1.46 * back;
        scratchKeyDir
          .set(
            focus.forward.x * facing + focus.right.x * 0.45,
            0.76,
            focus.forward.z * facing + focus.right.z * 0.45,
          )
          .normalize();
        scratchRimDir
          .set(
            -focus.forward.x * 0.72 - focus.right.x * 0.42,
            0.52,
            -focus.forward.z * 0.72 - focus.right.z * 0.42,
          )
          .normalize();
        updateSharedMToonLighting(scratchKeyDir, scratchRimDir);

        sun.position.set(
          focus.worldPos.x + scratchKeyDir.x * 78,
          focus.worldPos.y + scratchKeyDir.y * 78,
          focus.worldPos.z + scratchKeyDir.z * 78,
        );
        sun.target.position.set(focus.worldPos.x, focus.worldPos.y, focus.worldPos.z);

        rimLight.position.set(
          focus.worldPos.x + scratchRimDir.x * 48,
          focus.worldPos.y + scratchRimDir.y * 48,
          focus.worldPos.z + scratchRimDir.z * 48,
        );
        rimLight.target.position.set(focus.worldPos.x, focus.worldPos.y + 1.0, focus.worldPos.z);

        if (options?.overrideCameraMode) {
          cameraRig.setMode(options.overrideCameraMode);
        }
        cameraRig.update(
          focus,
          dt,
          snapshot.elapsedSec,
          options?.broadcastAngle ?? null,
          options?.snapCamera ?? false,
          options?.poseOverride?.speedMps ?? null,
          options?.poseOverride?.mode ?? null,
          sampleTrackAt(track, focus.branchId, focus.s).width,
          options?.rivalId ? snapshot.runners.find(r => r.id === options.rivalId) : undefined,
          options?.reducedMotion,
          snapshot.runners,
          place.forest > 0,
          options?.shotAge,
        );
      }

      cameraRig.camera.updateMatrixWorld();
      projection.multiplyMatrices(cameraRig.camera.projectionMatrix, cameraRig.camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(projection);
      runners.updateAll(
        snapshot.runners,
        dt,
        snapshot.elapsedSec,
        options?.poseOverride ?? null,
        cameraRig.camera.position,
        options?.reducedMotion,
        focus,
        frustum,
        options?.preparing,
      );
      vfx.consume(snapshot, snapshot.events, dt, options?.reducedMotion);
      if (options?.ghostPos) {
        pbBounds.center.copy(options.ghostPos);
        pbBounds.center.y += 1;
      }
      if (options?.ghostPos && focus && frustum.intersectsSphere(pbBounds) &&
          scratchFocusPos.copy(options.ghostPos).distanceTo(focus.worldPos) > 1.25 &&
          scratchFocusPos.distanceTo(cameraRig.camera.position) > 2.8) {
        runners.updateGhost(options.ghostPos, options.ghostYaw ?? 0, options.ghostPhase ?? 0);
      } else {
        runners.updateGhost(null, 0, 0);
      }

      envFx.update(snapshot.elapsedSec, cameraRig.camera.position);

      const activeAngle = cameraRig.currentAngleName;
      const focusSpeed = focus
        ? (options?.poseOverride?.speedMps ?? (focus.speed as number))
        : 0;
      const focusMode = focus
        ? (options?.poseOverride?.mode ?? focus.locomotion.tag)
        : 'cruise';
      const isZone = focusMode === 'zone';
      const isSpurt = focusMode === 'last_spurt';
      const focusDist = focus
        ? cameraRig.camera.position.distanceTo(
            scratchFocusPos.set(focus.worldPos.x, focus.worldPos.y + 1.0, focus.worldPos.z),
          )
        : 3.6;

      let dofStrength = 0.003;
      if (
        activeAngle === 'showcase' ||
        activeAngle === 'portrait' ||
        activeAngle === 'front_closeup' ||
        activeAngle === 'side_profile' ||
        activeAngle === 'corner_front45' ||
        activeAngle === 'side_45' ||
        activeAngle === 'low_hero' ||
        activeAngle === 'finish_photo'
      ) {
        dofStrength = 0.0082;
      } else if (isZone || isSpurt) {
        dofStrength = 0.0048;
      } else if (activeAngle === 'helicopter' || activeAngle === 'foot_closeup') {
        dofStrength = 0.0018;
      }

      const speedNorm = Math.max(0, Math.min(1, (focusSpeed - 13) / 11));
      const motionBlur =
        activeAngle === 'showcase' || activeAngle === 'foot_closeup'
          ? 0
          : speedNorm * (isZone ? 0.65 : isSpurt ? 0.44 : activeAngle === 'side_profile' ? 0.24 : 0.28);
      const vignette = isZone ? 0.26 : activeAngle === 'showcase' ? 0.15 : 0.12;

      trackHandle.reflect(renderer, scene, cameraRig.camera, focus);
      postFx.renderSceneAndFx(renderer, scene, cameraRig.camera, composer.readBuffer, {
        focusDist,
        dofStrength,
        motionBlur: options?.reducedMotion ? 0 : motionBlur,
        vignette,
        elapsedSec: snapshot.elapsedSec,
      });
      composer.render();
    },
    getVisualTelemetry(runnerId = lastFocusId) {
      const runnerMetrics = runners.getPlayerVisualMetrics(runnerId);
      let bottomPct = 0;
      let topPct = 0;
      if (runners.getRunnerBounds(runnerId, scratchFootBound, scratchHeadBound)) {
        scratchFootNdc.copy(scratchFootBound).project(cameraRig.camera);
        scratchHeadNdc.copy(scratchHeadBound).project(cameraRig.camera);
        bottomPct = (scratchFootNdc.y * 0.5 + 0.5) * 100;
        topPct = (scratchHeadNdc.y * 0.5 + 0.5) * 100;
      }
      return {
        runner: runnerMetrics,
        screenFrameBottomPct: Math.round(bottomPct * 10) / 10,
        screenFrameTopPct: Math.round(topPct * 10) / 10,
        screenHeightPct: Math.round(Math.abs(topPct - bottomPct) * 10) / 10,
        cameraSwingYawDeg: Math.round(cameraRig.currentSwingYawDeg * 10) / 10,
      };
    },
    spawnTestFootstepVfx(runnerId, foot, surface) {
      if (runners.getFootWorldPos(runnerId, foot, scratchVfxFoot)) {
        vfx.spawnContactBurstAt(scratchVfxFoot, surface, 8);
      }
    },
    resetEffects: vfx.reset,
    rebuildTrack(nextTrack) {
      track = nextTrack;
      runOut = createRunOut(nextTrack);
      trackHandle.dispose();
      scene.remove(envFx.group);
      envFx.dispose();
      envFx = createSky(nextTrack);
      scene.add(envFx.group);
      trackHandle = buildTrackWorld(scene, nextTrack, onPropsLoaded);
      warmTrack(trackHandle.group);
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
    loadCustomMotion(url) {
      return runners.loadCustomMotion(url);
    },
    get loadedVrmCount() {
      return runners.loadedVrmCount;
    },
    resize(width, height) {
      cameraRig.resize(width, height);
      renderer.setSize(width, height, false);
      const dpr = sceneRatio(width, height);
      postFx.resize(width * dpr, height * dpr);
      composer.setSize(width, height);
      bloomPass.resolution.set(width, height);
    },
    dispose() {
      trackHandle.dispose();
      envFx.dispose();
      runners.dispose();
      vfx.dispose();
      envTex.dispose();
      postFx.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
};
