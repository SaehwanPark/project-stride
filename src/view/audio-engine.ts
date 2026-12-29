import type { PerspectiveCamera } from 'three';
import { atMicrophone } from './broadcast-mic';
import type { CompiledTrack } from '@sim/track-math';
import { sceneryAt } from './scenery';
import { createStadium } from './stadium-audio';
import { createSendOff } from './send-off';
import type { RaceCall } from './race-calls';
import { createEffortVoice } from './effort-voice';
import { createFieldAudio } from './field-audio';
import { RaceMix } from './race-mix';
import { SIM_DT } from '@sim/constants';
import type { ScoreScene } from './score';
import {
  AUDIO_CHANNELS,
  type AudioChannel,
  type AudioLevels,
  type DomainEvent,
  type WorldSnapshot,
} from '@shared/index';

import { createFootfalls } from './footfalls';

export interface AudioEngine {
  unlock(): void;
  setPaused(paused: boolean): void;
  announce(cue: RaceCall | null): void;
  finish(won: boolean): void;
  signal(cue: 'inhale' | 'ready' | 'go'): void;
  reset(): void;
  setMuted(muted: boolean): void;
  readonly activeRivals: number;
  readonly musicSources: number;
  readonly arrangement: string;
  readonly levels: AudioLevels;
  setLevel(channel: AudioChannel, value: number): void;
  setScene(scene: ScoreScene): void;
  readonly isMuted: boolean;
  update(
    snapshot: WorldSnapshot,
    events: readonly DomainEvent[],
    track?: CompiledTrack,
    camera?: PerspectiveCamera,
  ): void;
  dispose(): void;
}

/**
 * Procedural Web Audio synthesizer triggered by DomainEvents and runner snapshot.
 * Uses optional voice clips and degrades silently when AudioContext is unavailable.
 */
export const createAudioEngine = (): AudioEngine => {
  let ctx: AudioContext | null = null;
  let mix: RaceMix | null = null;
  let playFootstep: ReturnType<typeof createFootfalls> | null = null;
  let field: ReturnType<typeof createFieldAudio> | null = null;
  let sendOff: ReturnType<typeof createSendOff> | null = null;
  let stadium: ReturnType<typeof createStadium> | null = null;
  let voice: ReturnType<typeof createEffortVoice> | null = null;
  let muted = false;
  let paused = false;
  let switching = false;
  // The score, voice tails and footfalls share this transport. If Esc
  // changes the request in flight, settle it before applying the last one.
  const syncTransport = () => {
    const audio = ctx;
    if (!audio || audio.state === 'closed' || switching) return;
    const requested = paused;
    switching = true;
    const settled = () => {
      switching = false;
      if (requested !== paused && audio === ctx) syncTransport();
    };
    void (requested ? audio.suspend() : audio.resume()).then(settled, settled);
  };
  let scene: ScoreScene = 'garage';
  const levels = { master: 90, effects: 100, music: 77, voice: 100 };
  const valid = (v: number) => Number.isFinite(v) && v >= 0 && v <= 100;
  try {
    muted = localStorage.getItem('stride.muted') === '1';
    for (const channel of AUDIO_CHANNELS) {
      const stored = localStorage.getItem('stride.volume.' + channel);
      if (stored !== null && valid(Number(stored))) levels[channel] = Number(stored);
    }
  } catch {
    /* Storage is optional. */
  }
  let lastHeartAt = 0;
  let clockOrigin: number | null = null;

  const init = (): void => {
    if (ctx || typeof AudioContext === 'undefined') return;
    try {
      ctx = new AudioContext();
      mix = new RaceMix(ctx);
      playFootstep = createFootfalls(ctx);
      field = createFieldAudio(playFootstep);
      voice = createEffortVoice(ctx);
      stadium = createStadium(ctx);
      sendOff = createSendOff(ctx);
      mix.setLevels(levels, muted, true);
      mix.score.setScene(scene);
    } catch {
      void ctx?.close();
      ctx = null;
    }
  };

  const playChime = (baseHz: number, endHz: number, duration: number, now: number): void => {
    if (!ctx || !mix || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + duration);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(mix.effects);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  };

  const playHeartbeat = (): void => {
    if (!ctx || !mix || muted) return;
    const now = ctx.currentTime;
    for (const offset of [0, 0.16]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(64, now + offset);
      osc.frequency.exponentialRampToValueAtTime(36, now + offset + 0.12);
      gain.gain.setValueAtTime(0.062, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
      osc.connect(gain);
      gain.connect(mix.effects);
      osc.start(now + offset);
      osc.stop(now + offset + 0.14);
    }
  };

  return {
    unlock() {
      if (paused) return;
      init();
      if (ctx?.state === 'suspended') syncTransport();
    },
    setPaused(next) {
      if (paused === next) return;
      paused = next;
      clockOrigin = null;
      syncTransport();
    },
    announce(cue) {
      if (mix && !muted && ctx?.state === 'running') stadium?.announce(cue, mix.voice);
    },
    finish(won) {
      if (!ctx || !mix || muted || ctx.state !== 'running') return;
      const t = ctx.currentTime;
      playChime(won ? 740 : 460, won ? 1180 : 290, 0.27, t);
      if (won) playChime(1130, 1450, 0.21, t + 0.14);
      voice?.settle(mix.voice, won);
      stadium?.finish(mix.stands);
    },
    signal(cue) {
      if (!ctx || !mix || muted || ctx.state !== 'running') return;
      if (cue === 'inhale') voice?.prepare(mix.voice);
      else if (cue === 'ready') playChime(540, 535, 0.135, ctx.currentTime);
      else playChime(1080, 1270, 0.34, ctx.currentTime);
    },
    reset() {
      clockOrigin = null;
      lastHeartAt = 0;
      stadium?.reset();
      sendOff?.reset();
      voice?.reset();
      field?.reset();
      mix?.reset();
    },
    get levels() {
      return { ...levels };
    },
    get musicSources() {
      return mix?.score.sources ?? 0;
    },
    get arrangement() {
      return mix?.score.arrangement ?? 'silent';
    },
    setLevel(channel, value) {
      if (!valid(value)) return;
      levels[channel] = value;
      mix?.setLevels(levels, muted, paused);
      try {
        localStorage.setItem('stride.volume.' + channel, String(value));
      } catch {
        /* In-memory changes work with storage disabled. */
      }
    },
    setScene(next) {
      scene = next;
      mix?.score.setScene(next);
    },
    setMuted(nextMuted) {
      if (muted === nextMuted) return;
      muted = nextMuted;
      if (muted) {
        stadium?.reset();
        sendOff?.reset();
        voice?.reset();
        field?.reset();
        mix?.reset();
      }
      mix?.setLevels(levels, muted, paused);
      try {
        localStorage.setItem('stride.muted', muted ? '1' : '0');
      } catch {
        /* Continue with the in-memory preference. */
      }
    },
    get activeRivals() {
      return field?.size ?? 0;
    },
    get isMuted() {
      return muted;
    },
    update(snapshot, events, track, camera) {
      if (paused || !ctx || !mix || muted || ctx.state !== 'running') return;
      const player = snapshot.runners.find((r) => r.isPlayer);
      if (!player) return;

      if (scene === 'finish_review') {
        // The final fixed step still owns its contact, but cannot reopen race loops.
        for (const e of events) {
          if (e.tag === 'footstep' && e.runnerId === player.id)
            playFootstep?.(e, mix.effects, ctx.currentTime);
        }
        return;
      }
      const mic = camera && atMicrophone(camera, player);
      const proximity = mic?.gain ?? 1;
      mix.narrowBackground(field?.crowded(snapshot, player) ?? false);
      mix.score.follow(player, snapshot.elapsedSec);
      const place = track && sceneryAt(track, player);
      const wind = mic ? player.speed * proximity * 0.45 : player.speed;
      mix.rush(wind, player.aero.tag === 'drafting', place?.forest, place?.coast);

      voice?.update(player, mix.voice, stadium?.speaking, proximity);
      if (!camera) voice?.nearby(snapshot.runners, player, mix.voice);
      if (track) sendOff?.update(mix.effects, track, player, camera);
      stadium?.update(snapshot, mix.stands);

      // Low stamina / bonk heartbeat cue
      const stamRatio = (player.stamina as number) / Math.max(1, player.staminaMax as number);
      if (!camera && (stamRatio < 0.24 || player.locomotion.tag === 'bonk')) {
        if (snapshot.elapsedSec - lastHeartAt > (player.locomotion.tag === 'bonk' ? 0.58 : 0.78)) {
          lastHeartAt = snapshot.elapsedSec;
          playHeartbeat();
        }
      }

      // A stable clock preserves sub-frame spacing. Rebase after suspension or a seek.
      const frameTime = ctx.currentTime;
      // Interpolation already puts the latest contact up to one tick ahead.
      const origin = frameTime - snapshot.elapsedSec + 0.002;
      if (clockOrigin === null || Math.abs(origin - clockOrigin) > 0.012) clockOrigin = origin;
      for (const ev of events) {
        const when = Math.max(
          frameTime,
          clockOrigin + ('tick' in ev ? ev.tick : ev.finishTick) * SIM_DT,
        );
        if (ev.tag === 'footstep') {
          if (ev.runnerId === player.id) {
            playFootstep?.(ev, mix.effects, when, (ev.pushOff ? 1.56 : 1) * proximity, mic?.pan);
            if (ev.pushOff === 'zone') {
              if (track?.metric.kind === 'metre') stadium?.onShout(when);
              voice?.shout(mix.voice, when, proximity);
            }
          } else field?.strike(ev, snapshot, player, mix.effects, when, camera);
        } else if (ev.tag === 'zone_activated' && ev.runnerId === player.id) {
          stadium?.focus(when, track?.metric.kind === 'metre');
          sendOff?.reset(when);
          mix.focus(when);
          voice?.focus(when);
        } else if (!camera && ev.tag === 'shortcut_entered' && ev.runnerId === player.id) {
          playChime(330, 620, 0.24, when);
        }
      }
    },
    dispose() {
      if (ctx) {
        void ctx.close();
        ctx = null;
      }
    },
  };
};
