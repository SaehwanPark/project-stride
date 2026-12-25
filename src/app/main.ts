import '../ui/styles.css';
import { asRadians, asTick, clampRatio01 } from '@shared/branded';
import {
  parseStageDefinition,
  type DebugTelemetry,
  type DomainEvent,
  type InputFrame,
  type RaceSummary,
  type ReplayTape,
  type RunnerId,
  type StageDefinition,
  type TuningLoadout,
} from '@shared/index';
import {
  buildReplayTape,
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
import { createGarageOverlay } from '@ui/garage';
import { createHud } from '@ui/hud';
import { createResultsOverlay } from '@ui/results';
import { createStageEditor } from '@ui/stage-editor';
import { createBasicScene } from '@view/scene';
import {
  loadGhostRecord,
  sampleGhostPoseAtTime,
  saveGhostRecord,
  type GhostRecord,
} from './ghost-store';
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

type AppMode = 'garage' | 'running' | 'finished';

const bootstrap = async (): Promise<void> => {
  await ensureRapierInit();
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');
  if (!canvas || !uiRoot) return;

  let stageDef = await loadDefaultStage();
  let track = compileTrack(stageDef);
  let activeLoadout: TuningLoadout = { ...DEFAULT_LOADOUT };
  let activeSeed = 20261225;
  let ghostRecord: GhostRecord | null = loadGhostRecord(track.id);

  // In ?testMode=1 start straight in running mode for deterministic QA stepping
  let mode: AppMode = isTestMode() ? 'running' : 'garage';
  let simState = createInitialSimState({
    track,
    seed: activeSeed,
    playerLoadout: activeLoadout,
    rivalCount: 7,
  });
  let lastEvents: DomainEvent[] = [];
  let recentEvents: string[] = [];
  let recordedPlayerFrames: InputFrame[] = [];
  let recordedEvents: DomainEvent[] = [];
  let recordedGhostSamples: { x: number; y: number; z: number; yaw: number }[] = [];
  let latestTape: ReplayTape | null = null;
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
    if (mode !== 'running') return;
    if (document.pointerLockElement === canvas || e.buttons === 4) {
      sceneHandle.addFreeLookDelta(e.movementX);
    } else if (Math.abs(e.movementX) > 0 && !isTestMode()) {
      sceneHandle.addFreeLookDelta(e.movementX * 0.25);
    }
  });

  const sceneHandle = createBasicScene(canvas, track);
  window.addEventListener('resize', () => {
    sceneHandle.resize(window.innerWidth, window.innerHeight);
  });

  const hud = createHud(uiRoot, {
    onOpenGarage: () => openGarage(),
  });

  const results = createResultsOverlay(uiRoot, {
    onWatchReplay: () => {
      // Phase 5 connects full broadcast highlight director; for now replay restarts run cleanly
      if (latestTape) {
        startRace(latestTape.playerLoadout, latestTape.seed);
      }
    },
    onRetry: () => startRace(activeLoadout),
    onBackToGarage: () => openGarage(),
  });

  const editor = createStageEditor(uiRoot, stageDef, {
    onApplyStage(nextStage) {
      stageDef = nextStage;
      track = compileTrack(stageDef);
      ghostRecord = loadGhostRecord(track.id);
      sceneHandle.rebuildTrack(track);
      garage.updateTrack(track, ghostRecord?.bestTimeSec ?? null);
      startRace(activeLoadout);
    },
    onClose() {
      editor.setOpen(false);
    },
  });

  const garage = createGarageOverlay(
    uiRoot,
    track,
    activeLoadout,
    ghostRecord?.bestTimeSec ?? null,
    {
      onStartRace: (nextLoadout) => startRace(nextLoadout),
      onLoadoutChange: (nextLoadout) => {
        activeLoadout = {
          style: nextLoadout.style,
          shoeId: nextLoadout.shoeId,
          skillIds: [...nextLoadout.skillIds],
        };
      },
      onToggleEditor: () => {
        const open = editor.element.classList.contains('hidden');
        editor.setOpen(open);
      },
    },
  );

  if (new URLSearchParams(window.location.search).get('editor') === '1') {
    editor.setOpen(true);
  }

  const syncOverlays = (): void => {
    garage.setOpen(mode === 'garage');
    hud.setVisible(mode === 'running');
    if (mode !== 'finished') results.hide();
  };

  const openGarage = (): void => {
    mode = 'garage';
    garage.updateTrack(track, ghostRecord?.bestTimeSec ?? null);
    syncOverlays();
  };

  const startRace = (loadout: TuningLoadout = activeLoadout, seed?: number): void => {
    activeLoadout = {
      style: loadout.style,
      shoeId: loadout.shoeId,
      skillIds: [...loadout.skillIds],
    };
    activeSeed = seed ?? ((activeSeed + 137) >>> 0);
    simState = createInitialSimState({
      track,
      seed: activeSeed,
      playerLoadout: activeLoadout,
      rivalCount: 7,
    });
    lastEvents = [];
    recentEvents = [];
    recordedPlayerFrames = [];
    recordedEvents = [];
    recordedGhostSamples = [];
    latestTape = null;
    mode = 'running';
    syncOverlays();
    renderOnce(SIM_DT, true);
  };

  syncOverlays();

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
      throttle: up ? 1 : down ? 0.25 : 0.88,
      brake: down ? 0.65 : 0,
      spurt: mouseButtons.left || keys.has('Space'),
      leanOrDraft: mouseButtons.right || keys.has('ShiftLeft') || keys.has('ShiftRight'),
      lookYaw: asRadians(0),
    };
  };

  const finalizeRace = (): void => {
    const player = simState.runners.find((r) => r.isPlayer) ?? simState.runners[0]!;
    const playerTimeSec =
      player.finishTick !== null ? (player.finishTick as number) * SIM_DT : null;
    const prevBest = ghostRecord?.bestTimeSec ?? null;
    const isNewBest =
      playerTimeSec !== null && (prevBest === null || playerTimeSec < prevBest);

    if (isNewBest && playerTimeSec !== null) {
      saveGhostRecord(track.id, playerTimeSec, recordedGhostSamples);
      ghostRecord = loadGhostRecord(track.id);
    }

    latestTape = buildReplayTape(
      track.id,
      activeSeed,
      activeLoadout,
      7,
      recordedPlayerFrames,
      recordedEvents,
      {
        tick: simState.tick as number,
        playerPos: player.worldPos,
        playerRank: player.rank,
        playerFinishTick: player.finishTick as number | null,
      },
    );

    const standings = [...simState.runners]
      .sort((a, b) => a.rank - b.rank)
      .map((r) => ({
        runnerId: r.id,
        name: r.name,
        isPlayer: r.isPlayer,
        strategy: r.strategy,
        colorHex: r.colorHex,
        rank: r.rank,
        finishTick: r.finishTick,
        finishTimeSec: r.finishTick !== null ? (r.finishTick as number) * SIM_DT : null,
        progress01:
          ((r.lap - 1) * (track.totalLength as number) + (r.s as number)) /
          Math.max(1, (track.totalLength as number) * track.laps),
      }));

    const summary: RaceSummary = {
      stageId: track.id,
      seed: activeSeed,
      playerRank: player.rank,
      playerTimeSec,
      isNewBest,
      previousBestSec: prevBest,
      overtakeCount: recordedEvents.filter(
        (e) => e.tag === 'overtake' && e.passerId === player.id,
      ).length,
      zoneCount: recordedEvents.filter(
        (e) => e.tag === 'zone_activated' && e.runnerId === player.id,
      ).length,
      shortcutCount: recordedEvents.filter(
        (e) => e.tag === 'shortcut_entered' && e.runnerId === player.id,
      ).length,
      bonkCount: recordedEvents.filter(
        (e) => e.tag === 'bonk_triggered' && e.runnerId === player.id,
      ).length,
      standings: standings.map((s) => ({
        ...s,
        progress01: clampRatio01(s.progress01),
      })),
    };

    mode = 'finished';
    syncOverlays();
    results.show(summary);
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
    recordedPlayerFrames.push(playerInput);
    const outcome = stepWorld(simState, inputs, track);
    simState = outcome.nextState;
    lastEvents = [...outcome.events];
    for (const ev of outcome.events) {
      if (ev.tag !== 'footstep') {
        recordedEvents.push(ev);
        recentEvents = [...recentEvents.slice(-11), `${ev.tag}@${simState.tick}`];
      }
    }
    if ((simState.tick as number) % 6 === 0) {
      const p = simState.runners.find((r) => r.isPlayer);
      if (p) {
        recordedGhostSamples.push({
          x: p.worldPos.x,
          y: p.worldPos.y,
          z: p.worldPos.z,
          yaw: p.headingYaw as number,
        });
      }
    }
    if (simState.raceFinished && mode === 'running') {
      finalizeRace();
    }
  };

  const renderOnce = (dt = SIM_DT, snapCamera = false): void => {
    const t0 = performance.now();
    const snapshot = buildWorldSnapshot(simState, track, lastEvents);
    const ghostPose =
      mode === 'running' ? sampleGhostPoseAtTime(ghostRecord, snapshot.elapsedSec) : null;
    sceneHandle.render(snapshot, dt, {
      snapCamera,
      ghostPos: ghostPose?.pos ?? null,
      ghostYaw: ghostPose?.yaw ?? 0,
      ghostPhase: ghostPose?.phase ?? 0,
    });
    if (mode === 'running') {
      hud.update(snapshot, lastEvents);
    }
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
      phase: mode,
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
        if (mode === 'running') stepOnce();
      }
      renderOnce(SIM_DT);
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
      startRace({ ...activeLoadout, ...loadout });
    },
    openGarage() {
      openGarage();
    },
    startReplay() {
      if (latestTape) startRace(latestTape.playerLoadout, latestTape.seed);
    },
    setForcedInput(input) {
      forcedInput = input;
    },
    listRivals() {
      return simState.runners
        .filter((r) => !r.isPlayer)
        .map((r) => ({ id: r.id, name: r.name, strategy: r.strategy, rank: r.rank }));
    },
  };

  renderOnce(SIM_DT, true);

  if (!isTestMode()) {
    let lastTime = performance.now();
    let accum = 0;
    const loop = (now: number): void => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      if (mode === 'running') {
        accum += dt;
        while (accum >= SIM_DT) {
          stepOnce();
          accum -= SIM_DT;
          if (mode !== 'running') {
            accum = 0;
            break;
          }
        }
      } else {
        accum = 0;
      }
      renderOnce(dt || SIM_DT);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } else {
    void asTick(0);
  }
};

void bootstrap();
