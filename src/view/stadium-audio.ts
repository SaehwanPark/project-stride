import type { WorldSnapshot } from '@shared/index';
import { calls, metersLeft, type RaceCall } from './race-calls';

export const createStadium = (ctx: AudioContext) => {
  let commentary: AudioBuffer | undefined;
  let cheers: AudioBuffer | undefined;
  let call: GainNode | null = null;
  let finalVoice: GainNode | null = null;
  let crowd: GainNode | null = null;
  const load = async (name: string) => {
    const response = await fetch('/assets/audio/' + name + '.mp3');
    if (!response.ok) return;
    return ctx.decodeAudioData(await response.arrayBuffer());
  };
  void load('grandstand')
    .then((b) => {
      cheers = b;
    })
    .catch(() => undefined);
  void load('race-calls')
    .then((b) => {
      commentary = b;
    })
    .catch(() => undefined);

  const fade = (gain: GainNode | null, now: number) => {
    gain?.gain.cancelScheduledValues(now);
    gain?.gain.setTargetAtTime(0, now, 0.012);
  };
  return {
    get speaking() {
      return call !== null;
    },
    announce(cue: RaceCall | null, output: AudioNode) {
      const t = ctx.currentTime;
      fade(call, t);
      call = finalVoice = null;
      if (!cue || !commentary) return;
      const [, offset, duration] = calls[cue];
      const source = ctx.createBufferSource();
      source.buffer = commentary;
      call = ctx.createGain();
      const level = cue === 'double' || cue === 'lead' ? 0.6 : 0.49;
      call.gain.setValueAtTime(0, t);
      call.gain.linearRampToValueAtTime(level, t + 0.023);
      call.gain.setValueAtTime(level, t + duration - 0.075);
      call.gain.linearRampToValueAtTime(0, t + duration);
      if (cue === 'final') {
        finalVoice = ctx.createGain();
        source.connect(call).connect(finalVoice).connect(output);
      } else source.connect(call).connect(output);
      source.start(t, offset, duration);
    },
    update(race: WorldSnapshot, output: AudioNode) {
      const player = race.runners.find((r) => r.isPlayer);
      if (!player || !cheers) return;
      const left = metersLeft(race, player.progress01);
      if (left > 100) return;
      if (!crowd) {
        const source = ctx.createBufferSource();
        source.buffer = cheers;
        crowd = ctx.createGain();
        crowd.gain.value = 0;
        source.connect(crowd).connect(output);
        source.start();
      }
      const level = 0.17 + 0.74 * (1 - left / 100);
      crowd.gain.setTargetAtTime(level, ctx.currentTime, 0.12);
    },
    finish(output: AudioNode) {
      if (!cheers) return;
      const t = ctx.currentTime;
      const source = ctx.createBufferSource();
      source.buffer = cheers;
      crowd = ctx.createGain();
      crowd.gain.setValueAtTime(0, t);
      crowd.gain.linearRampToValueAtTime(0.87, t + 0.08);
      crowd.gain.exponentialRampToValueAtTime(0.001, t + 2.85);
      source.connect(crowd).connect(output);
      source.start(t, 4.4, 2.95);
    },
    focus(at: number, measured: boolean) {
      if (!measured || !finalVoice) {
        fade(call, at);
        call = finalVoice = null;
      }
      fade(crowd, at);
    },
    onShout(at: number) {
      // Make room only at the actual push-off. Keep the syllable envelope
      // on its own gain so it cannot be truncated by the mix adjustment.
      if (!finalVoice) return;
      const gain = finalVoice.gain;
      gain.setTargetAtTime(0.53, at, 0.016);
      gain.setTargetAtTime(1, at + 0.37, 0.055);
    },
    reset() {
      fade(call, ctx.currentTime);
      fade(crowd, ctx.currentTime);
      crowd = call = finalVoice = null;
    },
  };
};
