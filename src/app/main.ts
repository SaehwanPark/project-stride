import '../ui/styles.css';
import { asRadians, asTick } from '@shared/branded';
import {
  parseStageDefinition,
  type DebugTelemetry,
  type DomainEvent,
  type InputFrame,
  type RunnerId,
  type StageDefinition,
} from '@shared/index';
import {
  buildWorldSnapshot,
  compileTrack,
  createInitialSimState,
  DEFAULT_LOADOUT,
  ensureRapierInit,
  generateAiInput,
  SIM_DT,
  stepWorld,
  TEST_OVAL_STAGE,
} from '@sim/index';
import { createStageEditor } from '@ui/stage-editor';
import { createBasicScene } from '@view/scene';
import './debug-bridge';

const isTestMode = (): boolean =>
  new URLSearchParams(window.location.search).get('testMode') === '1';

const loadDefaultStage = async (): Promise<StageDefinition> => {
  try {
    const res = await fetch('/assets/stages/coastal-shrine.json');
    if (!res.ok) return TEST_OVAL_STAGE;
    const raw = (await res.json()) as unknown;
    const parsed = parseStageDefinition(raw);
    return parsed.ok ? parsed.value : TEST_OVAL_STAGE;
  } catch {
    return TEST_OVAL_STAGE;
  }
};

const bootstrap = async (): Promise<void> => {
  await ensureRapierInit();
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');
  if (!canvas) return;

  let stageDef = await loadDefaultStage();
  let track = compileTrack(stageDef);
  let simState = createInitialSimState({
    track,
    seed: 20261225,
    playerLoadout: DEFAULT_LOADOUT,
    rivalCount: 7,
  });
  let lastEvents: DomainEvent[] = [];
  let recentEvents: string[] = [];
  let frameCount = 0;
  let lastFrameMs = 0;
  let avgFrameMs = 16.6;
  let cameraAngle = 'rear';
  let forcedInput: {
    steer?: number;
    throttle?: number;
    spurt?: boolean;
    leanOrDraft?: boolean;
  } | null = null;

  const keys = new Set<string>();
  const mouseButtons = { left: false, right: false };
  window.addEventListener('keydown', (e) => keys.add(e.code));
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) mouseButtons.left = true;
    if (e.button === 2) mouseButtons.right = true;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouseButtons.left = false;
    if (e.button === 2) mouseButtons.right = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('mousemove', (e) => {
    if (document.pointerLockElement === canvas || e.buttons === 4) {
      sceneHandle.addFreeLookDelta(e.movementX);
    } else if (Math.abs(e.movementX) > 0 && !isTestMode()) {
      sceneHandle.addFreeLookDelta(e.movementX * 0.28);
    }
  });

  const sceneHandle = createBasicScene(canvas, track);
  if (uiRoot && new URLSearchParams(window.location.search).get('editor') === '1') {
    const editor = createStageEditor(uiRoot, stageDef, {
      onApplyStage(nextStage) {
        stageDef = nextStage;
        track = compileTrack(stageDef);
        sceneHandle.rebuildTrack(track);
        simState = createInitialSimState({
          track,
          seed: 20261225,
          playerLoadout: DEFAULT_LOADOUT,
          rivalCount: 7,
        });
        recentEvents = [];
        renderOnce(SIM_DT, true);
      },
      onClose() {
        editor.setOpen(false);
      },
    });
    editor.setOpen(true);
  }
  window.addEventListener('resize', () => {
    sceneHandle.resize(window.innerWidth, window.innerHeight);
  });

  const readPlayerInput = (): InputFrame => {
    if (forcedInput) {
      return {
        steer: forcedInput.steer ?? 0,
        throttle: forcedInput.throttle ?? 1,
        brake: 0,
        spurt: forcedInput.spurt ?? false,
        leanOrDraft: forcedInput.leanOrDraft ?? false,
        lookYaw: asRadians(0),
      };
    }
    const left = keys.has('KeyA') || keys.has('ArrowLeft') ? -1 : 0;
    const right = keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0;
    const up = keys.has('KeyW') || keys.has('ArrowUp');
    const down = keys.has('KeyS') || keys.has('ArrowDown');
    return {
      steer: left + right,
      throttle: up ? 1 : down ? 0.25 : 0.85,
      brake: down ? 0.6 : 0,
      spurt: mouseButtons.left || keys.has('Space'),
      leanOrDraft: mouseButtons.right || keys.has('ShiftLeft') || keys.has('ShiftRight'),
      lookYaw: asRadians(0),
    };
  };

  const stepOnce = (): void => {
    const inputs = new Map<RunnerId, InputFrame>();
    const playerInput = readPlayerInput();
    for (const r of simState.runners) {
      if (r.isPlayer) {
        inputs.set(r.id, playerInput);
      } else {
        inputs.set(r.id, generateAiInput(r, simState.runners, track, simState.tick));
      }
    }
    const outcome = stepWorld(simState, inputs, track);
    simState = outcome.nextState;
    lastEvents = [...outcome.events];
    for (const ev of outcome.events) {
      if (ev.tag !== 'footstep') {
        recentEvents = [...recentEvents.slice(-11), `${ev.tag}@${simState.tick}`];
      }
    }
  };

  const renderOnce = (dt = SIM_DT, snapCamera = false): void => {
    const t0 = performance.now();
    const snapshot = buildWorldSnapshot(simState, track, lastEvents);
    sceneHandle.render(snapshot, dt, { snapCamera });
    const frameDt = performance.now() - t0;
    frameCount += 1;
    lastFrameMs = frameDt;
    avgFrameMs = avgFrameMs * 0.9 + frameDt * 0.1;
  };

  const getTelemetry = (): DebugTelemetry => {
    const snap = buildWorldSnapshot(simState, track, lastEvents);
    const player = snap.runners.find((r) => r.isPlayer) ?? snap.runners[0]!;
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    return {
      phase: snap.raceFinished ? 'finished' : 'running',
      tick: snap.tick as number,
      elapsedSec: snap.elapsedSec,
      speedMps: player.speed as number,
      speedKmh: (player.speed as number) * 3.6,
      stamina: player.stamina as number,
      staminaMax: player.staminaMax as number,
      zoneCharge: player.zoneCharge as number,
      surface: player.surface,
      branchId: player.branchId,
      progress01: player.progress01 as number,
      rank: player.rank,
      s: player.s as number,
      d: player.d as number,
      worldPos: player.worldPos,
      locomotion: player.locomotion.tag,
      aero: player.aero.tag,
      cameraFov: sceneHandle.camera.fov,
      cameraAngle,
      frameCount,
      lastFrameMs,
      avgFrameMs,
      jsHeapMB: mem ? mem.usedJSHeapSize / (1024 * 1024) : null,
      rendererBackend: sceneHandle.backendName,
      recentEvents,
      runnerCount: snap.runners.length,
    };
  };

  window.__GAME_DEBUG__ = {
    advance(ticks: number) {
      const count = Math.max(0, Math.floor(ticks));
      for (let i = 0; i < count; i++) {
        stepOnce();
      }
      renderOnce();
      return getTelemetry();
    },
    getTelemetry,
    setCameraAngle(angle: string) {
      cameraAngle = angle;
      if (
        angle === 'auto' ||
        angle === 'rear' ||
        angle === 'side' ||
        angle === 'front' ||
        angle === 'chase' ||
        angle === 'side_track' ||
        angle === 'low_hero' ||
        angle === 'helicopter' ||
        angle === 'finish_photo'
      ) {
        sceneHandle.setCameraAngle(angle);
      }
      renderOnce(SIM_DT, true);
    },
    startRace(loadout) {
      simState = createInitialSimState({
        track,
        seed: 20261225,
        playerLoadout: { ...DEFAULT_LOADOUT, ...loadout },
        rivalCount: 7,
      });
      recentEvents = [];
      renderOnce();
    },
    openGarage() {},
    startReplay() {},
    setForcedInput(input) {
      forcedInput = input;
    },
    listRivals() {
      return simState.runners
        .filter((r) => !r.isPlayer)
        .map((r) => ({ id: r.id, name: r.name, strategy: r.strategy, rank: r.rank }));
    },
  };

  renderOnce();

  if (!isTestMode()) {
    let lastTime = performance.now();
    let accum = 0;
    const loop = (now: number): void => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      accum += dt;
      while (accum >= SIM_DT) {
        stepOnce();
        accum -= SIM_DT;
      }
      renderOnce();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } else {
    void asTick(0);
  }
};

void bootstrap();
