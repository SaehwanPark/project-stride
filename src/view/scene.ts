import { personalBestView, type PersonalBest } from './personal-best';
import { litSignals } from '@shared/start-signal';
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
import { BAY_LAYER } from './bay-reflection';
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
      comparison?: boolean;
      shotAge?: number;
      overrideCameraMode?: DebugCameraMode | null;
      focusRunnerId?: string | null;
      rivalId?: string | null;
      reducedMotion?: boolean;
      preparing?: boolean;
      coastSeconds?: number;
      snapCamera?: boolean;
      previousRun?: PersonalBest;
      ghostPos?: { x: number; y: number; z: number } | null;
      ghostYaw?: number;
      ghostPhase?: number;
      poseOverride?: DebugPoseOverride | null;
      frameCamera?: (camera: THREE.PerspectiveCamera) => void;
    },
  ): void;
  getVisualTelemetry(runnerId?: string): SceneVisualTelemetry;
  spawnTestFootstepVfx(
    runnerId: string,
    foot: 'left' | 'right',
    surface: WorldSnapshot['runners'][number]['surface'],
  ): void;
  resetEffects(): void;
  rebuildTrack(nextTrack: CompiledTrack): void;
  setCameraAngle(angle: DebugCameraMode): void;
  addFreeLookDelta(dx: number): void;
  loadCustomVrm(url: string): Promise<boolean>;
  loadCustomMotion(url: string): Promise<boolean>;
  readonly loadedVrmCount: number;
  readonly ready: Promise<void>;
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

  const sunDirection = new THREE.Vector3();
  const rimDirection = new THREE.Vector3();
  const hemi = new THREE.HemisphereLight(0xbde4ff, 0x2f6b42, 0.88);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1d2, 2.25);
  sun.position.set(160, 220, -200);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 220;
  const shadowSpan = 22;
  sun.shadow.camera.left = -shadowSpan;
  sun.shadow.camera.right = shadowSpan;
  sun.shadow.camera.top = shadowSpan;
  sun.shadow.camera.bottom = -shadowSpan;
  sun.shadow.bias = -0.000247;
  sun.shadow.normalBias = 0.014;
  scene.add(sun);
  scene.add(sun.target);

  const rimLight = new THREE.DirectionalLight(0x7fd8ff, 1.38);
  rimLight.position.set(-120, 80, 140);
  scene.add(rimLight);
  scene.add(rimLight.target);
  for (const light of [hemi, sun, rimLight]) light.layers.enable(BAY_LAYER);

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
    athleteSky,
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
    sunDirection.set(dusk ? -1 : 0.48, dusk ? 0.19 : 0.68, dusk ? -0.1 : -0.55).normalize();
    rimDirection.set(-sunDirection.x, 0.38, -sunDirection.z).normalize();
    scene.background = new THREE.Color(dusk ? 0xfa9b76 : 0x288ef5);
    scene.fog = new THREE.FogExp2(dusk ? 0xf9ac90 : 0x9bd4ff, dusk ? 0.00163 : 0.00052);
    sun.color.setHex(dusk ? 0xffc48e : 0xfff1d2);
    hemi.color.setHex(dusk ? 0xffd4e5 : 0xbde4ff);
    hemi.groundColor.setHex(dusk ? 0x705d99 : 0x77b4ee);
    hemi.intensity = dusk ? 1.16 : 1.28;
    rimLight.intensity = 0.721;
    updateSharedMToonLighting(sunDirection, rimDirection);
    rimLight.color.setHex(dusk ? 0xffac70 : 0x7fd8ff);
    return createEnvironmentFx(sunDirection, course.biome, course.metric);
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
  const runners = createRunnerViewPool(
    scene,
    () => track,
    onPropsLoaded,
    warmTrack,
    cast,
    performers,
  );
  const pb = performers?.personalBest
    ? personalBestView(performers.personalBest, postFx)
    : undefined;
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
  const scratchLook = new THREE.Vector3();
  const shutter = new THREE.Vector2();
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
      const signal = options?.preparing
        ? litSignals(snapshot.elapsedSec)
        : options?.overrideCameraMode === 'showcase'
          ? 0
          : 'go';
      trackHandle.update(snapshot, options?.reducedMotion, signal);
      const focus =
        (options?.focusRunnerId
          ? snapshot.runners.find((r) => r.id === options.focusRunnerId)
          : undefined) ??
        snapshot.runners.find((r) => r.isPlayer) ??
        snapshot.runners[0];

      const rival = options?.rivalId
        ? snapshot.runners.find((r) => r.id === options.rivalId)
        : undefined;
      const compare =
        options?.comparison &&
        focus?.isPlayer &&
        rival &&
        focus.branchId === rival.branchId &&
        focus.lap === rival.lap;
      if (focus) {
        lastFocusId = focus.id;

        const light = options?.poseOverride?.lighting;
        const place = sceneryAt(track, focus);
        const forest = light ? Number(light === 'forest') : place.forest;
        const coast = light ? Number(light === 'coast') : place.coast;
        const dusk = track.biome === 'sunset_harbor';
        athleteSky.set(forest, coast, Number(light === 'backlight'), Number(dusk));
        // Fixed in the world, including during camera cuts and replay seeks.
        sun.position.copy(focus.worldPos).addScaledVector(sunDirection, 78);
        sun.target.position.copy(focus.worldPos);
        rimLight.position.copy(focus.worldPos).addScaledVector(rimDirection, 48);
        rimLight.target.position.copy(focus.worldPos);
        sun.intensity = dusk ? 3.78 : 2.58 - forest * 1.22;
        if (options?.overrideCameraMode) {
          cameraRig.setMode(options.overrideCameraMode);
        }
        if (options?.frameCamera) options.frameCamera(cameraRig.camera);
        else
          cameraRig.update(
            focus,
            dt,
            snapshot.elapsedSec,
            options?.broadcastAngle ?? null,
            options?.snapCamera ?? false,
            options?.poseOverride?.speedMps ?? null,
            options?.poseOverride?.mode ?? null,
            sampleTrackAt(track, focus.branchId, focus.s).width,
            rival,
            options?.reducedMotion,
            snapshot.runners,
            place.forest > 0,
            options?.comparison && !compare ? undefined : options?.shotAge,
            compare,
            track.metric,
          );
      }

      cameraRig.camera.updateMatrixWorld();
      // The face receives a soft fill from the lens. The rim and the
      // directional shadows still point at the sun, even as the camera cuts.
      cameraRig.camera.getWorldDirection(scratchLook);
      const backlit = THREE.MathUtils.smoothstep(scratchLook.dot(sunDirection), 0.04, 0.887);
      if (!options?.poseOverride?.lighting) athleteSky.z = backlit;
      scratchLook.negate().multiplyScalar(0.53).addScaledVector(sunDirection, 0.61);
      scratchLook.y = 0.444;
      updateSharedMToonLighting(scratchLook, sunDirection);
      projection.multiplyMatrices(
        cameraRig.camera.projectionMatrix,
        cameraRig.camera.matrixWorldInverse,
      );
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
        options?.broadcastAngle === 'finish_drive',
        options?.overrideCameraMode === 'showcase',
        compare ? rival : undefined,
      );
      trackHandle.shade(snapshot.runners, performers);
      vfx.consume(snapshot, snapshot.events, dt, options?.reducedMotion);
      const record = options?.previousRun;
      const origin = record?.player.worldPos ?? options?.ghostPos;
      let fade = 0;
      if (origin && focus) {
        pbBounds.center.copy(origin);
        pbBounds.center.y += 1;
        if (frustum.intersectsSphere(pbBounds)) {
          const gap = scratchFocusPos.copy(origin).distanceTo(focus.worldPos);
          const distance = scratchFocusPos.distanceTo(cameraRig.camera.position);
          fade =
            THREE.MathUtils.smoothstep(gap, 1.25, 1.94) *
            THREE.MathUtils.smoothstep(distance, 2.8, 3.42);
        }
      }
      pb?.show(record, fade, track, snapshot.elapsedSec, dt, !!options?.reducedMotion);
      if (fade > 0 && origin && (!pb || !record)) {
        runners.updateGhost(
          origin,
          record?.player.headingYaw ?? options?.ghostYaw ?? 0,
          record?.player.stridePhase ?? options?.ghostPhase ?? 0,
          record?.player.shoeId,
        );
      } else {
        runners.updateGhost(null, 0, 0);
      }

      envFx.update(snapshot.elapsedSec, cameraRig.camera.position);

      const activeAngle = cameraRig.currentAngleName;
      const focusSpeed = focus ? (options?.poseOverride?.speedMps ?? (focus.speed as number)) : 0;
      const focusMode = focus ? (options?.poseOverride?.mode ?? focus.locomotion.tag) : 'cruise';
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
        activeAngle === 'finish_drive' ||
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
          : speedNorm *
            (isZone ? 0.65 : isSpurt ? 0.44 : activeAngle === 'side_profile' ? 0.24 : 0.28);
      const vignette = isZone ? 0.26 : activeAngle === 'showcase' ? 0.15 : 0.12;

      // While tracking, pan the scenery in the projected direction of the
      // course. Depth determines how far each post travels during exposure.
      if (compare && !options?.reducedMotion) {
        const camera = cameraRig.camera;
        const exposure = focusSpeed / 180;
        const scale = exposure / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
        scratchLook.copy(focus.forward).transformDirection(camera.matrixWorldInverse);
        shutter.set(scratchLook.x / camera.aspect, scratchLook.y).multiplyScalar(scale);
      } else shutter.set(0, 0);
      if (focus) performers?.light.update(renderer, scene, focus.worldPos, sunDirection);
      pb?.draw(renderer, cameraRig.camera);
      envFx.reflect(renderer, scene, cameraRig.camera);
      trackHandle.reflect(renderer, scene, cameraRig.camera, focus);
      postFx.renderSceneAndFx(renderer, scene, cameraRig.camera, composer.readBuffer, {
        focusDist,
        dofStrength: compare ? 0.012 : dofStrength,
        shutter,
        showcase: activeAngle === 'showcase',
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
    get ready() { return trackHandle.ready; },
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
      pb?.dispose();
      postFx.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
};
