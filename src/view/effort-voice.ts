import type { RunnerSnapshot } from '@shared/index';

const effort = [
  [6.615, 0.45],
  [9.58, 0.49],
  [10.5, 0.5],
  [11.418, 0.47],
] as const;
const gasp = [
  [12.291, 0.47],
  [13.268, 0.48],
  [14.207, 0.51],
] as const;
const soft = [
  [0.78, 0.88],
  [4.16, 0.77],
] as const;

export const createEffortVoice = (ctx: AudioContext) => {
  let phrases: AudioBuffer | null = null;
  let previous = -1;
  let available = 0;
  let current: GainNode | null = null;
  const fade = (at: number) => {
    current?.gain.cancelScheduledValues(at);
    current?.gain.setTargetAtTime(0, at, 0.009);
    current = null;
    available = 0;
  };
  void fetch('/assets/audio/isol-effort.mp3')
    .then((response) => response.arrayBuffer())
    .then((bytes) => ctx.decodeAudioData(bytes))
    .then((buffer) => {
      phrases = buffer;
    })
    .catch(() => {
      /* A failed optional voice must never stop the race. */
    });

  const play = (
    slice: readonly [number, number],
    strength: number,
    bus: AudioNode,
    at: number,
    rate = 1,
  ) => {
    if (!phrases || at < available) return;
    const [offset, duration] = slice;
    const end = at + duration / rate;
    const gain = ctx.createGain();
    current = gain;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(strength, at + 0.026);
    gain.gain.setValueAtTime(strength, end - 0.105);
    gain.gain.linearRampToValueAtTime(0, end);
    const source = ctx.createBufferSource();
    source.buffer = phrases;
    source.playbackRate.value = rate;
    source.connect(gain).connect(bus);
    source.start(at, offset, duration);
    available = end;
  };

  return {
    prepare(bus: AudioNode) {
      play([0.04, 1.62], 0.21, bus, ctx.currentTime);
    },
    focus(at: number) {
      fade(at);
      available = at + 0.6;
    },
    shout(bus: AudioNode, at: number) {
      fade(at);
      play([15.135, 0.61], 0.25, bus, at);
    },
    update(runner: RunnerSnapshot, bus: AudioNode) {
      const cycle = Math.floor(runner.breathCount);
      if (cycle === previous) return;
      previous = cycle;
      if (runner.breathCount - cycle > 0.16 || !cycle || runner.finishTick !== null) return;
      const mode = runner.locomotion.tag;
      const fatigue = 1 - runner.stamina / Math.max(1, runner.staminaMax);
      const at = ctx.currentTime + 0.009;
      const rate = 0.965 + (cycle % 4) * 0.022;
      if (mode === 'bonk') {
        play(gasp[cycle % gasp.length]!, 0.145, bus, at, rate);
      } else if (mode === 'last_spurt' || mode === 'zone' || runner.recovery > 0) {
        play(effort[cycle % effort.length]!, 0.12 - runner.recovery * 0.025, bus, at, rate);
      } else {
        play(
          soft[cycle % 2]!,
          0.12 + fatigue * 0.095 + Math.max(0, runner.slope) * 0.28,
          bus,
          at,
          rate,
        );
      }
    },
    reset() {
      previous = -1;
      fade(ctx.currentTime);
    },
  };
};
