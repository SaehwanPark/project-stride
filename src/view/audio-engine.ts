import { RaceMix } from './race-mix';
import { SIM_DT } from '@sim/constants';
import type { DomainEvent, SurfaceTable, WorldSnapshot } from '@shared/index';

const FOOTSTEP_FREQ: SurfaceTable<number> = {
  asphalt: 185,
  dirt: 118,
  turf: 92,
  shallow_water: 280,
  stairs: 215,
};

export interface AudioEngine {
  unlock(): void;
  reset(): void;
  setMuted(muted: boolean): void;
  readonly isMuted: boolean;
  update(snapshot: WorldSnapshot, events: readonly DomainEvent[]): void;
  dispose(): void;
}

/**
 * Procedural Web Audio synthesizer triggered by DomainEvents and runner snapshot.
 * Requires zero external sound files and degrades silently when AudioContext is unavailable.
 */
export const createAudioEngine = (): AudioEngine => {
  let ctx: AudioContext | null = null;
  let mix: RaceMix | null = null;
  let muted = false;
  try {
    muted = localStorage.getItem('stride.muted') === '1';
  } catch { /* Storage is optional. */ }
  let lastHeartAt = 0;
  let clockOrigin: number | null = null;

  const init = (): void => {
    if (ctx || typeof AudioContext === 'undefined') return;
    try {
      ctx = new AudioContext();
      mix = new RaceMix(ctx);
      mix.master.gain.value = muted ? 0 : 1;
    } catch {
      void ctx?.close();
      ctx = null;
    }
  };

  const playFootstep = (freq: number, intensity: number, now: number): void => {
    if (!ctx || !mix || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.45, now + 0.055);
    gain.gain.setValueAtTime(0.05 * Math.max(0.2, intensity), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(mix.effects);
    osc.start(now);
    osc.stop(now + 0.065);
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
      gain.gain.setValueAtTime(0.11, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.13);
      osc.connect(gain);
      gain.connect(mix.effects);
      osc.start(now + offset);
      osc.stop(now + offset + 0.14);
    }
  };

  return {
    unlock() {
      init();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume();
      }
    },
    reset() {
      clockOrigin = null;
      lastHeartAt = 0;
      mix?.reset();
    },
    setMuted(nextMuted) {
      if (muted === nextMuted) return;
      muted = nextMuted;
      if (muted) mix?.reset();
      if (mix && ctx) mix.master.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.008);
      try {
        localStorage.setItem('stride.muted', muted ? '1' : '0');
      } catch { /* Continue with the in-memory preference. */ }
    },
    get isMuted() {
      return muted;
    },
    update(snapshot, events) {
      if (!ctx || !mix || muted || ctx.state !== 'running') return;
      const player = snapshot.runners.find((r) => r.isPlayer);
      if (!player) return;

      mix.rush(player.speed, player.aero.tag === 'drafting');

      // Low stamina / bonk heartbeat cue
      const stamRatio = (player.stamina as number) / Math.max(1, player.staminaMax as number);
      if (stamRatio < 0.24 || player.locomotion.tag === 'bonk') {
        if (snapshot.elapsedSec - lastHeartAt > (player.locomotion.tag === 'bonk' ? 0.58 : 0.78)) {
          lastHeartAt = snapshot.elapsedSec;
          playHeartbeat();
        }
      }

      // A stable clock preserves sub-frame spacing. Rebase after suspension or a seek.
      const frameTime = ctx.currentTime;
      const origin = frameTime - snapshot.elapsedSec + 0.018;
      if (clockOrigin === null || Math.abs(origin - clockOrigin) > 0.035) clockOrigin = origin;
      for (const ev of events) {
        const when = Math.max(
          frameTime,
          clockOrigin + ('tick' in ev ? ev.tick : ev.finishTick) * SIM_DT,
        );
        if (ev.tag === 'footstep' && ev.runnerId === player.id) {
          playFootstep(FOOTSTEP_FREQ[ev.surface], ev.intensity, when);
        } else if (ev.tag === 'zone_activated' && ev.runnerId === player.id) {
          playChime(523, 1046, 0.42, when);
        } else if (ev.tag === 'slingshot_triggered' && ev.runnerId === player.id) {
          playChime(392, 784, 0.28, when);
        } else if (ev.tag === 'overtake' && ev.passerId === player.id) {
          playChime(440, 660, 0.18, when);
        } else if (ev.tag === 'shortcut_entered' && ev.runnerId === player.id) {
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
