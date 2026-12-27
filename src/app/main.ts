import '../ui/styles.css';
import { asMeters, asMps, asRadians, asTick } from '@shared/branded';
import {
  type DebugTelemetry,
  type DomainEvent,
  type InputFrame,
  type RaceSummary,
  type ReplayTape,
  type CameraCut,
  type TuningLoadout,
} from '@shared/index';
import {
  buildReplayTape,
  buildWorldSnapshot,
  compileTrack,
  computeBlendedStrideMeta,
  createInitialSimState,
  ensureRapierInit,
  type SimState,
  SIM_DT,
  SHOE_CATALOG,
  stepRaceFrame,
  TrackPhysicsWorld,
} from '@sim/index';
import { createGarageOverlay } from '@ui/garage';
import { createStartGrid, GRID_SECONDS } from '@ui/start-grid';
import { createFinishBanner } from '@ui/finish-banner';
import { FINISH_SECONDS, PHOTO_SECONDS } from '@view/run-out';
import { createHud } from '@ui/hud';
import { createResultsOverlay } from '@ui/results';
import { createStageEditor } from '@ui/stage-editor';
import { calls, createCommentary, type RaceCall } from '@view/race-calls';
import { createReplayCalls } from '@view/replay-calls';
import { createAudioEngine } from '@view/audio-engine';
import { buildHighlightCuts, findActiveCut } from '@view/highlight-director';
import { loadCast } from '@view/athlete';
import { createBasicScene } from '@view/scene';
import type { DebugPoseOverride } from '@view/runner-view';
import {
  sampleGhostPoseAtTime,
  type GhostSample,
} from './ghost-store';
import { loadCampaign } from './campaign';
import { createReplayIndex } from './replay-index';
import './debug-bridge';

const isTestMode = (): boolean =>
  new URLSearchParams(window.location.search).get('testMode') === '1';

type AppMode = 'garage' | 'countdown' | 'running' | 'finish_review' | 'finished' | 'broadcast_replay';

const bootstrap = async (): Promise<void> => {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const uiRoot = document.getElementById('ui-root');
  if (!canvas || !uiRoot) return;

  const cast = new URLSearchParams(window.location.search).get('cast') ?? 'atelier';
  const [performers] = await Promise.all([
    cast === 'atelier' ? loadCast() : null,
    ensureRapierInit(),
  ]);
  const campaign = await loadCampaign();
  let track = compileTrack(campaign.current.stage);
  let activeLoadout = campaign.current.loadout;
  let activeSeed = 20261225;
  let finishTime = 0;
  let gridTime = 0;
  let previewTime = 0;
  let previewPhase = 0;
  let reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    const saved = localStorage.getItem('stride.reducedMotion');
    if (saved !== null) reducedMotion = saved === '1';
  } catch { /* Retain the system preference. */ }
  let previewRunning = !reducedMotion;

  // In ?testMode=1 start straight in running mode for deterministic QA stepping
  let mode: AppMode = isTestMode() ? 'running' : 'garage';
  let simState = createInitialSimState({
    track,
    seed: activeSeed,
    playerLoadout: activeLoadout,
    rivalCount: 7,
  });
  let prevSimState = simState;
  let physicsWorld = new TrackPhysicsWorld(track);
  const pendingEvents: DomainEvent[] = [];
  let recentEvents: string[] = [];
  let recordedPlayerFrames: InputFrame[] = [];
  let recordedEvents: DomainEvent[] = [];
  const startSample = (): GhostSample => {
    const player = simState.runners[0]!;
    return { ...player.worldPos, yaw: player.headingYaw, phase: player.stridePhase };
  };
  let recordedGhostSamples: GhostSample[] = [startSample()];
  let latestTape: ReplayTape | null = null;
  let replayIndex = createReplayIndex(simState);
  let raceResult: SimState | null = null;
  let replayCuts: CameraCut[] = [];
  let lastCut: CameraCut | null = null;
  let replayHold = 0;
  let highlightSeconds = 0;
  let replayLength = 0;
  let playedFrames = 0;
  let fullBroadcast = false;
  let lastSummary: RaceSummary | null = null;
  let frameCount = 0;
  let lastFrameMs = 0;
  let avgFrameMs = 16.6;
  let poseOverride: DebugPoseOverride | null = null;
  let forcedInput: {
    steer?: number;
    throttle?: number;
    spurt?: boolean;
    leanOrDraft?: boolean;
  } | null = null;

  const keys = new Set<string>();
  const mouseButtons = { left: false, right: false };
  const clearInput = () => {
    keys.clear();
    mouseButtons.left = mouseButtons.right = false;
  };
  window.addEventListener('blur', clearInput);
  window.addEventListener('keydown', (e) => {
    if (!e.repeat && (mode === 'running' || mode === 'countdown')) keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('mousedown', (e) => {
    if (mode !== 'running' && mode !== 'countdown') return;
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

  let prepareFrame = 0;
  const sceneHandle = createBasicScene(canvas, track, () => {
    if (mode !== 'garage') {
      renderOnce(SIM_DT, true);
      return;
    }
    // Upload the full field, including its shadow pass, before a fast skip.
    // Coalesce model callbacks and restore the garage in the same paint.
    cancelAnimationFrame(prepareFrame);
    prepareFrame = requestAnimationFrame(() => {
      if (mode !== 'garage') return;
      sceneHandle.render(buildWorldSnapshot(simState, track, []), SIM_DT, {
        overrideCameraMode: 'rear',
        snapCamera: true,
      });
      renderOnce(SIM_DT, true);
    });
  }, cast, performers);
  const audio = createAudioEngine();
  const caption = document.createElement('div');
  caption.className = 'race-caption';
  caption.setAttribute('role', 'status');
  uiRoot.appendChild(caption);
  let commentary = createCommentary();
  let speaking: RaceCall | null = null;
  const announce = (cue: RaceCall | null) => {
    if (speaking === cue) return;
    speaking = cue;
    caption.textContent = cue ? calls[cue][0] : '';
    audio.announce(cue);
  };
  const resetCalls = () => {
    commentary = createCommentary();
    announce(null);
  };

  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM' && !event.repeat && !event.metaKey && !event.ctrlKey &&
        !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)) {
      audio.setMuted(!audio.isMuted);
      garage.syncMute(audio.isMuted);
    }
  });
  document.addEventListener('visibilitychange', () => {
    // Retain the cue identity. Resuming the tab must not repeat its opening.
    audio.reset();
    audio.setScene(document.hidden ? 'silent' : mode);
    clearInput();
  });

  // Lightweight speed lines element (pure CSS radial rays toggled by high speed / Zone)
  const speedLines = document.createElement('div');
  speedLines.className = 'speed-lines';
  uiRoot.appendChild(speedLines);

  // Broadcast replay exit bar
  const replayBar = document.createElement('div');
  replayBar.className = 'replay-bar hidden';
  replayBar.innerHTML = `
    <span class="replay-symbol" aria-hidden="true"></span>
    <span class="replay-title" data-el="replay-label">하이라이트 리플레이</span>
    <button type="button" class="btn-secondary small" data-act="exit-replay" title="결과로 (Esc)">결과로</button>
    <button type="button" class="btn-secondary small" data-act="replay-retry">재도전</button>
    <span class="replay-progress" aria-hidden="true"><i></i></span>
  `;
  uiRoot.appendChild(replayBar);
  const progressFill = replayBar.querySelector('.replay-progress i') as HTMLElement;
  const replayLabelEl = replayBar.querySelector('[data-el="replay-label"]') as HTMLElement;
  replayBar.querySelector('[data-act="exit-replay"]')?.addEventListener('click', () => showResults());
  replayBar.querySelector('[data-act="replay-retry"]')?.addEventListener('click', () => startRace());

  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });
  window.addEventListener('resize', () => {
    sceneHandle.resize(window.innerWidth, window.innerHeight);
    if (isTestMode()) renderOnce(0, true);
  });

  const hud = createHud(uiRoot, {
    onOpenGarage: () => openGarage(),
    onRetire: () => {
      if (mode === 'running') finalizeRace();
    },
  });

  hud.setCourse(campaign.current.stage.surfaces);

  const durationFrames = (cuts: readonly CameraCut[]) =>
    cuts.reduce((sum, cut) => sum + cut.endTick - cut.startTick, 0) + Math.round(PHOTO_SECONDS / SIM_DT);

  const startBroadcastReplay = (full = false): void => {
    if (!latestTape || latestTape.finalPlayerTimeSec === null || mode !== 'finished') return;
    fullBroadcast = full;
    replayCuts = buildHighlightCuts(latestTape, full);
    replayLength = durationFrames(replayCuts);
    playedFrames = 0;
    lastCut = null;
    replayHold = 0;
    simState = createInitialSimState({
      track,
      seed: latestTape.seed,
      playerLoadout: latestTape.playerLoadout,
      rivalCount: latestTape.rivalCount,
    });
    prevSimState = simState;
    pendingEvents.length = 0;
    sceneHandle.resetEffects();
    mode = 'broadcast_replay';
    sceneHandle.setCameraAngle('rear');
    syncOverlays();
    commentary = createReplayCalls(latestTape, replayCuts);
    renderOnce(SIM_DT, true);
  };

  const results = createResultsOverlay(uiRoot, {
    onWatchReplay: startBroadcastReplay,
    onNext: () => selectRound(2),
    onRetry: () => startRace(activeLoadout),
    onBackToGarage: () => openGarage(),
  });

  const changeCourse = () => {
    const { stage, loadout } = campaign.current;
    activeLoadout = loadout;
    track = compileTrack(stage);
    physicsWorld.dispose();
    physicsWorld = new TrackPhysicsWorld(track);
    sceneHandle.rebuildTrack(track);
    editor.setStage(stage);
    hud.setCourse(stage.surfaces);
  };

  const selectRound = (round: 1 | 2) => {
    if ((mode !== 'garage' && mode !== 'finished') || !campaign.select(round)) return;
    changeCourse();
    openGarage();
  };

  const editor = createStageEditor(uiRoot, campaign.current.stage, {
    onApplyStage(nextStage) {
      campaign.practice(nextStage);
      changeCourse();
      startRace();
    },
    onClose() {
      editor.setOpen(false);
    },
  });

  const garage = createGarageOverlay(
    uiRoot,
    track,
    activeLoadout,
    campaign.current.ghost?.bestTimeSec ?? null,
    {
      campaign: campaign.status,
      onSelectRound: selectRound,
      previewRunning,
      reducedMotion,
      audioSettings: () => ({ levels: audio.levels, muted: audio.isMuted }),
      onLevel: (channel, value) => audio.setLevel(channel, value),
      onMute: (muted) => audio.setMuted(muted),
      onMotionChange: (reduce) => {
        reducedMotion = reduce;
        try {
          localStorage.setItem('stride.reducedMotion', reduce ? '1' : '0');
        } catch { /* Keep the in-memory setting. */ }
      },
      onPreview: (running) => { previewRunning = running; },
      onStartRace: (nextLoadout) => startRace(nextLoadout),
      onLoadoutChange: (nextLoadout) => {
        activeLoadout = {
          style: nextLoadout.style,
          shoeId: nextLoadout.shoeId,
          skillIds: [...nextLoadout.skillIds],
        };
        campaign.equip(activeLoadout);
      },
      onToggleEditor: () => {
        const open = editor.element.classList.contains('hidden');
        editor.setOpen(open);
      },
      onLoadCustomVrm: (url) => {
        void sceneHandle.loadCustomVrm(url).then((ok) => {
          if (ok) renderOnce(SIM_DT, true);
        });
      },
      onLoadCustomMotion: (url) => {
        void sceneHandle.loadCustomMotion(url).then((ok) => {
          if (ok) renderOnce(SIM_DT, true);
        });
      },
    },
  );

  if (new URLSearchParams(window.location.search).get('editor') === '1') {
    editor.setOpen(true);
  }

  const skipGrid = () => {
    if (mode === 'countdown') gridTime = GRID_SECONDS;
  };
  const grid = createStartGrid(uiRoot, skipGrid);
  const showResults = (): void => {
    if (!lastSummary) return;
    // A mid-replay exit restores the official snapshot, including all seven rivals.
    if (mode === 'broadcast_replay' && raceResult) {
      simState = prevSimState = raceResult;
      sceneHandle.setCameraAngle('reaction');
    }
    mode = 'finished';
    pendingEvents.length = 0;
    sceneHandle.resetEffects();
    syncOverlays();
    results.show(lastSummary, highlightSeconds, campaign.status(), track.nameKo);
  };
  const finish = createFinishBanner(uiRoot, showResults);
  const syncOverlays = (): void => {
    if (mode !== 'finish_review') finish.hide();
    if (mode !== 'running' && mode !== 'countdown') {
      clearInput();
      forcedInput = null;
    }
    resetCalls();
    if (mode !== 'countdown') grid.hide();
    audio.reset();
    audio.setScene(document.hidden ? 'silent' : mode);
    garage.setOpen(mode === 'garage');
    hud.setVisible(mode === 'running');
    replayBar.classList.toggle('hidden', mode !== 'broadcast_replay');
    if (mode !== 'finished') results.hide();
    if (mode !== 'running') {
      speedLines.style.opacity = '0';
    }
  };

  const openGarage = (): void => {
    pendingEvents.length = 0;
    sceneHandle.resetEffects();
    mode = 'garage';
    latestTape = null;
    raceResult = null;
    lastSummary = null;
    simState = createInitialSimState({ track, seed: activeSeed, playerLoadout: activeLoadout, rivalCount: 7 });
    prevSimState = simState;
    replayIndex = createReplayIndex(simState);
    sceneHandle.setCameraAngle('showcase');
    garage.updateTrack(track, campaign.current.ghost?.bestTimeSec ?? null, activeLoadout);
    syncOverlays();
    renderOnce(SIM_DT, true);
  };

  // The next animation frame starts both paths with the same fixed input step.
  const launch = (): void => {
    if (mode !== 'countdown') return;
    mode = 'running';
    sceneHandle.setCameraAngle('rear');
    syncOverlays();
    grid.signal();
    stepOnce();
  };
  window.addEventListener('keydown', (event) => {
    if (event.code !== 'Escape' || event.repeat) return;
    if (mode === 'finish_review' || mode === 'broadcast_replay') showResults();
    else skipGrid();
  });

  const startRace = (
    loadout: TuningLoadout = activeLoadout,
    seed?: number,
    skipIntro = isTestMode(),
  ): void => {
    activeLoadout = {
      style: loadout.style,
      shoeId: loadout.shoeId,
      skillIds: [...loadout.skillIds],
    };
    clearInput();
    editor.setOpen(false);
    activeSeed = seed ?? ((activeSeed + 137) >>> 0);
    simState = createInitialSimState({
      track,
      seed: activeSeed,
      playerLoadout: activeLoadout,
      rivalCount: 7,
    });
    prevSimState = simState;
    pendingEvents.length = 0;
    sceneHandle.resetEffects();
    recentEvents = [];
    recordedPlayerFrames = [];
    raceResult = null;
    replayIndex = createReplayIndex(simState);
    recordedEvents = [];
    recordedGhostSamples = [startSample()];
    latestTape = null;
    lastSummary = null;
    finishTime = 0;
    gridTime = 0;
    mode = skipIntro ? 'running' : 'countdown';
    sceneHandle.setCameraAngle(skipIntro ? 'rear' : 'grid');
    syncOverlays();
    if (!skipIntro) {
      grid.begin(SHOE_CATALOG.find((shoe) => shoe.id === loadout.shoeId)?.nameKo ?? '');
      grid.update(0);
    }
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
    const prevBest = campaign.finish(playerTimeSec, recordedGhostSamples);
    const isNewBest =
      playerTimeSec !== null && prevBest !== null && playerTimeSec < prevBest;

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

    const finishSnapshot = buildWorldSnapshot(simState, track, []);
    const standings = finishSnapshot.runners
      .map((r, index) => ({
        bibNumber: index + 1,
        remainingMeters: Math.max(0, (1 - r.progress01) * finishSnapshot.totalLength),
        runnerId: r.id,
        name: r.name,
        isPlayer: r.isPlayer,
        strategy: r.strategy,
        colorHex: r.colorHex,
        rank: r.rank,
        finishTick: r.finishTick,
        finishTimeSec: r.finishTick !== null ? (r.finishTick as number) * SIM_DT : null,
        progress01: r.progress01,
      }))
      .sort((a, b) => a.rank - b.rank);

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
      standings,
    };

    lastSummary = summary;
    raceResult = simState;
    if (playerTimeSec === null) {
      showResults();
      return;
    }
    highlightSeconds = Math.round(durationFrames(buildHighlightCuts(latestTape)) * SIM_DT);
    mode = 'finish_review';
    finishTime = 0;
    syncOverlays();
    finish.show(summary);
    audio.finish(player.rank === 1);
  };

  const advanceFinish = (dt: number) => {
    if (document.hidden || !lastSummary) return;
    finishTime += dt;
    if (finishTime >= FINISH_SECONDS) {
      showResults();
    } else if (finishTime >= 2.04) {
      announce(lastSummary.isNewBest ? 'pb' : null);
    } else if (finishTime >= 0.23) {
      announce(lastSummary.playerRank === 1 ? 'win' : 'finish');
    }
  };

  const stepOnce = (): void => {
    const playerInput = readPlayerInput();
    recordedPlayerFrames.push(playerInput);
    prevSimState = simState;
    const outcome = stepRaceFrame(simState, playerInput, track);
    simState = outcome.nextState;
    replayIndex.record(simState);
    for (const r of simState.runners) {
      physicsWorld.syncRunner(r.id, r.worldPos);
    }
    physicsWorld.step();
    pendingEvents.push(...outcome.events);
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
          phase: p.stridePhase,
        });
      }
    }
    if (simState.raceFinished && mode === 'running') {
      finalizeRace();
    }
  };

  const stepReplayOnce = (flushBeforeJump = false): boolean => {
    if (!latestTape || simState.tick >= latestTape.playerFrames.length) {
      if (++replayHold >= Math.round(PHOTO_SECONDS / SIM_DT)) showResults();
      return true;
    }
    const next = simState.tick + 1;
    if (!findActiveCut(replayCuts, next)) {
      const cut = replayCuts.find(c => c.startTick > next);
      if (!cut) {
        showResults();
        return true;
      }
      // At 30 Hz the outgoing shot can still own an unpainted contact.
      if (flushBeforeJump && pendingEvents.length) return false;
      pendingEvents.length = 0;
      announce(null);
      audio.reset();
      audio.setScene(document.hidden ? 'silent' : mode);
      sceneHandle.resetEffects();
      simState = replayIndex.before(cut.startTick, latestTape, track);
    }
    prevSimState = simState;
    const out = stepRaceFrame(simState, latestTape.playerFrames[simState.tick]!, track);
    simState = out.nextState;
    playedFrames++;
    pendingEvents.push(...out.events);
    return true;
  };

  const lerpNum = (a: number, b: number, t: number): number => a + (b - a) * t;
  const lerpAngle = (a: number, b: number, t: number): number =>
    a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
  const lerpNormVec = (
    a: { x: number; y: number; z: number },
    b: { x: number; y: number; z: number },
    t: number,
  ): { x: number; y: number; z: number } => {
    const x = lerpNum(a.x, b.x, t);
    const y = lerpNum(a.y, b.y, t);
    const z = lerpNum(a.z, b.z, t);
    const len = Math.hypot(x, y, z) || 1;
    return { x: x / len, y: y / len, z: z / len };
  };

  const renderOnce = (dt = SIM_DT, snapCamera = false, interpAlpha = 1): void => {
    const t0 = performance.now();
    const base = buildWorldSnapshot(simState, track, pendingEvents);
    const previewSpeed = previewRunning ? 18 : 0;
    if (mode === 'garage') {
      previewTime += dt;
      const stride = computeBlendedStrideMeta(previewSpeed, activeLoadout.style);
      previewPhase += stride.cyclesPerSec * Math.PI * 2 * dt * 0.55;
    }
    const currSnap = mode === 'garage' ? {
      ...base,
      elapsedSec: previewTime + 3,
      runners: base.runners.map(r => r.isPlayer ? {
        ...r, shoeId: activeLoadout.shoeId, style: activeLoadout.style,
        speed: asMps(previewSpeed), stridePhase: asRadians(previewPhase),
        breathCount: previewTime * 0.54,
      } : r),
    } : mode === 'countdown' ? { ...base, elapsedSec: gridTime } : base;
    const snapshot =
      interpAlpha >= 0.999 || prevSimState === simState
        ? currSnap
        : (() => {
            const alpha = Math.max(0, Math.min(1, interpAlpha));
            return {
              ...currSnap,
              elapsedSec: lerpNum(prevSimState.tick * SIM_DT, currSnap.elapsedSec, alpha),
              runners: currSnap.runners.map((cr, idx) => {
                const pr = prevSimState.runners[idx];
                if (!pr || pr.id !== cr.id) return cr;
                const jumpDist = Math.hypot(
                  cr.worldPos.x - pr.worldPos.x,
                  cr.worldPos.y - pr.worldPos.y,
                  cr.worldPos.z - pr.worldPos.z,
                );
                if (jumpDist > 6.0) return cr;
                return {
                  ...cr,
                  // Keep the stance prediction on the same time sample as the visible ankle.
                  // A new lap or a branch transition resets the spline coordinate.
                  s: cr.branchId === pr.branchId && Math.abs(cr.s - pr.s) < 6
                    ? asMeters(lerpNum(pr.s, cr.s, alpha)) : cr.s,
                  // At a merge the new station is already a full tick ahead. Subtract
                  // the untravelled fraction before predicting the landing tread.
                  pathOffset: asMeters(
                    lerpNum(pr.avoidance?.offset ?? 0, cr.pathOffset ?? 0, alpha) -
                    (cr.branchId !== pr.branchId || cr.lap !== pr.lap ? cr.speed * SIM_DT * (1 - alpha) : 0),
                  ),
                  d: asMeters(lerpNum(pr.avoidance?.d ?? pr.d, cr.d, alpha)),
                  worldPos: {
                    x: lerpNum(pr.worldPos.x, cr.worldPos.x, alpha),
                    y: lerpNum(pr.worldPos.y, cr.worldPos.y, alpha),
                    z: lerpNum(pr.worldPos.z, cr.worldPos.z, alpha),
                  },
                  speed: lerpNum(pr.speed as number, cr.speed as number, alpha) as typeof cr.speed,
                  lateralVel: asMps(lerpNum(pr.avoidance?.velocity ?? pr.lateralVel, cr.lateralVel, alpha)),
                  stridePhase: lerpNum(
                    pr.stridePhase as number,
                    cr.stridePhase as number,
                    alpha,
                  ) as typeof cr.stridePhase,
                  headingYaw: lerpAngle(
                    pr.headingYaw as number,
                    cr.headingYaw as number,
                    alpha,
                  ) as typeof cr.headingYaw,
                  leanAngle: lerpNum(
                    pr.leanAngle as number,
                    cr.leanAngle as number,
                    alpha,
                  ) as typeof cr.leanAngle,
                  bankAngle: lerpNum(
                    pr.bankAngle as number,
                    cr.bankAngle as number,
                    alpha,
                  ) as typeof cr.bankAngle,
                  slope: lerpNum(pr.slope, cr.slope, alpha),
                  forward: lerpNormVec(pr.forward, cr.forward, alpha),
                  right: lerpNormVec(pr.right, cr.right, alpha),
                  up: lerpNormVec(pr.up, cr.up, alpha),
                  groundHeight: lerpNum(
                    pr.groundHeight as number,
                    cr.groundHeight as number,
                    alpha,
                  ) as typeof cr.groundHeight,
                };
              }),
            };
          })();
    const activeCut =
      mode === 'broadcast_replay' ? findActiveCut(replayCuts, simState.tick) : null;
    const sameMove = activeCut?.lensStartTick !== undefined &&
      lastCut?.lensStartTick === activeCut.lensStartTick && lastCut.endTick === activeCut.startTick;
    const cutChanged = activeCut !== lastCut && !sameMove;
    lastCut = activeCut;
    if (activeCut) {
      const fraction = Math.min(1, (playedFrames + replayHold) / replayLength);
      progressFill.style.transform = `scaleX(${fraction})`;
      const rank = snapshot.runners.find(r => r.isPlayer)?.rank;
      const label = `${fullBroadcast ? '전체 중계' : '하이라이트'} · ${activeCut.reason}` +
        (snapshot.tick > 0 ? ` · ${rank}위` : '');
      if (label !== replayLabelEl.textContent) replayLabelEl.textContent = label;
    }

    const ghostPose =
      mode === 'running' ? sampleGhostPoseAtTime(campaign.current.ghost, snapshot.elapsedSec) : null;
    const judging = mode === 'finish_review';
    const photo = judging && finishTime < PHOTO_SECONDS;
    const keepFinish = judging || (mode === 'finished' && finishTime > 0 && simState.raceFinished);
    const opponent = photo || activeCut?.angle === 'finish_photo'
      ? snapshot.runners.find(r => r.rank === (lastSummary?.playerRank === 1 ? 2 : (lastSummary?.playerRank ?? 2) - 1))
      : undefined;
    sceneHandle.render(snapshot, dt, {
      coastSeconds: keepFinish ? Math.max(0, finishTime - PHOTO_SECONDS) : 0,
      reducedMotion,
      preparing: mode === 'countdown',
      snapCamera: snapCamera || cutChanged || mode === 'countdown' || judging,
      rivalId: opponent?.id ?? activeCut?.rivalId ?? null,
      overrideCameraMode: mode === 'garage' ? 'showcase' : judging ? photo ? 'finish_photo' : 'reaction' : null,
      broadcastAngle: activeCut?.angle ?? null,
      shotAge: activeCut?.lensStartTick === undefined ? undefined
        : Math.max(0, snapshot.elapsedSec - activeCut.lensStartTick * SIM_DT),
      focusRunnerId: activeCut?.focusRunnerId ?? null,
      ghostPos: ghostPose?.pos ?? null,
      ghostYaw: ghostPose?.yaw ?? 0,
      ghostPhase: ghostPose?.phase ?? 0,
      poseOverride: mode === 'garage' ? { soloShot: true } : poseOverride,
    });

    const player = snapshot.runners.find((r) => r.isPlayer);
    if (mode === 'running') {
      if (snapshot.tick >= 38) grid.hide();
      hud.update(snapshot, pendingEvents, isTestMode());
      if (player) {
        const sp = poseOverride?.speedMps ?? (player.speed as number);
        const locoTag = poseOverride?.mode ?? player.locomotion.tag;
        const boostBonus =
          locoTag === 'zone'
            ? 0.45
            : player.aero.tag === 'slingshot_burst' || locoTag === 'last_spurt'
              ? 0.3
              : 0;
        const alpha = Math.max(0, Math.min(0.65, (sp - 16.5) * 0.045 + boostBonus));
        speedLines.style.opacity = reducedMotion ? '0' : alpha.toFixed(2);
      }
    }

    // The finish tick may change the overlay before the next paint.
    if (pendingEvents.length || mode === 'running' || mode === 'broadcast_replay') {
      if (!document.hidden) {
        if (mode === 'running' || activeCut) announce(commentary(snapshot));
        audio.update(snapshot, pendingEvents, track, activeCut ? sceneHandle.camera : undefined);
      }
      if (mode === 'finished') audio.reset();
    }
    pendingEvents.length = 0;
    const frameDt = performance.now() - t0;
    frameCount += 1;
    lastFrameMs = frameDt;
    avgFrameMs = avgFrameMs * 0.9 + frameDt * 0.1;
  };

  const getTelemetry = (): DebugTelemetry => {
    const snap = buildWorldSnapshot(simState, track, []);
    const player = snap.runners.find((r) => r.isPlayer) ?? snap.runners[0]!;
    const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
    const vis = sceneHandle.getVisualTelemetry(player.id);
    const speedMps = poseOverride?.speedMps ?? (player.speed as number);
    return {
      phase: mode,
      stageId: track.id,
      playerLoadout: activeLoadout,
      bestTimeSec: campaign.current.ghost?.bestTimeSec ?? null,
      tick: snap.tick as number,
      elapsedSec: snap.elapsedSec,
      speedMps,
      speedKmh: speedMps * 3.6,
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
      locomotion: poseOverride?.mode ?? player.locomotion.tag,
      aero: poseOverride?.aero ?? player.aero.tag,
      cameraFov: sceneHandle.camera.fov,
      cameraAngle: sceneHandle.currentCameraAngle,
      frameCount,
      lastFrameMs,
      avgFrameMs,
      jsHeapMB: mem ? mem.usedJSHeapSize / (1024 * 1024) : null,
      rendererBackend: sceneHandle.backendName,
      recentEvents,
      runnerCount: snap.runners.length,
      musicSources: audio.musicSources,
      arrangement: audio.arrangement,
      activeRivalFootfalls: audio.activeRivals,
      visual: vis.runner
        ? {
            ...vis.runner,
            screenFrameBottomPct: vis.screenFrameBottomPct,
            screenFrameTopPct: vis.screenFrameTopPct,
            screenHeightPct: vis.screenHeightPct,
            cameraSwingYawDeg: vis.cameraSwingYawDeg,
          }
        : undefined,
    };
  };

  window.__GAME_DEBUG__ = {
    advance(ticks: number) {
      const count = Math.max(0, Math.floor(ticks));
      for (let i = 0; i < count; i++) {
        if (mode === 'running') stepOnce();
        else if (mode === 'finish_review') advanceFinish(SIM_DT);
        else if (mode === 'broadcast_replay' && !stepReplayOnce(count <= 6)) {
          // A manual multi-step frame can straddle the exact edit point too.
          renderOnce(SIM_DT);
          stepReplayOnce();
        }
      }
      // Debug seeks must not play the skipped interval as a single burst.
      if (count > 6) {
        if (mode === 'broadcast_replay') announce(null);
        else resetCalls();
        audio.reset();
        pendingEvents.length = 0;
        sceneHandle.resetEffects();
      }
      renderOnce(SIM_DT, count > 2);
      return getTelemetry();
    },
    getTelemetry,
    setCameraAngle(angle: string) {
      if (
        angle === 'auto' ||
        angle === 'rear' ||
        angle === 'side' ||
        angle === 'front' ||
        angle === 'chase' ||
        angle === 'showcase' ||
        angle === 'portrait' ||
        angle === 'front_closeup' ||
        angle === 'side_profile' ||
        angle === 'foot_closeup' ||
        angle === 'corner_front45' ||
        angle === 'side_45' ||
        angle === 'draft_track' ||
        angle === 'side_track' ||
        angle === 'low_hero' ||
        angle === 'helicopter' ||
        angle === 'finish_photo'
      ) {
        sceneHandle.setCameraAngle(angle);
      }
      renderOnce(SIM_DT, true);
    },
    setPoseOverride(override) {
      poseOverride = override;
      renderOnce(SIM_DT, true);
    },
    spawnFootstepVfx(foot) {
      const snap = buildWorldSnapshot(simState, track, []);
      const player = snap.runners.find((r) => r.isPlayer) ?? snap.runners[0];
      if (player) {
        sceneHandle.spawnTestFootstepVfx(player.id, foot, player.surface);
        renderOnce(SIM_DT, true);
      }
    },
    startRace(loadout) {
      startRace({ ...activeLoadout, ...loadout }, undefined, true);
    },
    openGarage() {
      openGarage();
    },
    startReplay(full) {
      startBroadcastReplay(full);
    },
    setForcedInput(input) {
      forcedInput = input;
    },
    listRivals() {
      return simState.runners
        .filter((r) => !r.isPlayer)
        .map((r) => ({ id: r.id, name: r.name, strategy: r.strategy, rank: r.rank }));
    },
    getLoadedVrmCount() {
      return sceneHandle.loadedVrmCount;
    },
  };

  renderOnce(SIM_DT, true);
  document.getElementById('loader')?.remove();

  if (!isTestMode()) {
    let lastTime = performance.now();
    let accum = 0;
    const loop = (now: number): void => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      let launched = false;
      if (mode === 'countdown') {
        accum = 0;
        const previous = gridTime;
        if (!document.hidden) gridTime += dt;
        if (previous < 0.87 && gridTime >= 0.87) audio.signal('inhale');
        if (gridTime >= GRID_SECONDS) {
          launch();
          launched = true;
        } else if (grid.update(gridTime)) audio.signal('ready');
      } else if (mode === 'running') {
        accum += dt;
        while (accum >= SIM_DT) {
          stepOnce();
          accum -= SIM_DT;
          if (mode !== 'running') {
            accum = 0;
            break;
          }
        }
      } else if (mode === 'finish_review') {
        accum = 0;
        advanceFinish(dt);
      } else if (mode === 'broadcast_replay') {
        accum += dt;
        while (accum >= SIM_DT) {
          if (!stepReplayOnce(true)) break;
          accum -= SIM_DT;
          if (mode !== 'broadcast_replay') {
            accum = 0;
            break;
          }
        }
      } else {
        accum = 0;
      }
      const alpha = mode === 'running' || (mode === 'broadcast_replay' && !simState.raceFinished)
        ? Math.min(1, accum / SIM_DT) : 1;
      renderOnce(dt || SIM_DT, launched, launched ? 1 : alpha);
      if (launched) audio.signal('go');
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  } else {
    void asTick(0);
  }
};

void bootstrap();
