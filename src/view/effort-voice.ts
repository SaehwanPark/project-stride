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
  let nearby: GainNode | null = null;
  let nextBreath = 0;
  const quietField = (t: number) => {
    nearby?.gain.cancelScheduledValues(t);
    nearby?.gain.setTargetAtTime(0, t, 0.012);
    nearby = null;
  };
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
    settle(bus: AudioNode, won: boolean) {
      play(won ? effort[0] : gasp[1], won ? 0.19 : 0.16, bus, ctx.currentTime, won ? 1.04 : 0.88);
    },
    prepare(bus: AudioNode) {
      play([0.04, 1.62], 0.21, bus, ctx.currentTime);
    },
    focus(at: number) {
      fade(at);
      quietField(at);
      nextBreath = at + 0.96;
      available = at + 0.6;
    },
    shout(bus: AudioNode, at: number, proximity = 1) {
      fade(at);
      play([15.135, 0.61], 0.25 * proximity, bus, at);
    },
    update(runner: RunnerSnapshot, bus: AudioNode, speaking = false, proximity = 1) {
      const cycle = Math.floor(runner.breathCount);
      if (cycle === previous) return;
      previous = cycle;
      if (runner.breathCount - cycle > 0.16 || !cycle || runner.finishTick !== null) return;
      const mode = runner.locomotion.tag;
      const fatigue = 1 - runner.stamina / Math.max(1, runner.staminaMax);
      const at = ctx.currentTime + 0.009;
      const level = (speaking ? 0.52 : 1) * proximity;
      const rate = 0.965 + (cycle % 4) * 0.022;
      if (mode === 'bonk') {
        play(gasp[cycle % gasp.length]!, 0.145 * level, bus, at, rate);
      } else if (mode === 'last_spurt' || mode === 'zone' || runner.recovery > 0) {
        play(
          effort[cycle % effort.length]!,
          (0.12 - runner.recovery * 0.025) * level,
          bus,
          at,
          rate,
        );
      } else {
        play(
          soft[cycle % 2]!,
          (0.12 + fatigue * 0.095 + Math.max(0, runner.slope) * 0.28) * level,
          bus,
          at,
          rate,
        );
      }
    },
    nearby(runners: readonly RunnerSnapshot[], listener: RunnerSnapshot, bus: AudioNode) {
      const t = ctx.currentTime;
      if (!phrases || t < nextBreath) return;
      let nearest = 3.2;
      let bib = -1;
      let pan = 0;
      runners.forEach((r, index) => {
        if (r.isPlayer || r.finishTick !== null || r.breathCount < 1 || r.breathCount % 1 > 0.12)
          return;
        const dx = r.worldPos.x - listener.worldPos.x;
        const dz = r.worldPos.z - listener.worldPos.z;
        const distance = Math.hypot(dx, dz, r.worldPos.y - listener.worldPos.y);
        if (distance >= nearest) return;
        nearest = distance;
        bib = index;
        pan = Math.tanh(dx * listener.right.x + dz * listener.right.z) * 0.94;
      });
      if (bib < 0) return;
      const source = ctx.createBufferSource();
      source.buffer = phrases;
      const rate = 0.81 + ((bib * 5) % 8) * 0.051;
      const [offset, duration] =
        effort[(bib + Math.floor(runners[bib]!.breathCount)) % effort.length]!;
      source.playbackRate.value = rate;
      const stereo = ctx.createStereoPanner();
      stereo.pan.value = pan;
      nearby = ctx.createGain();
      const strength = 0.083 * (1 - nearest / 4);
      nearby.gain.setValueAtTime(0, t);
      nearby.gain.linearRampToValueAtTime(strength, t + 0.025);
      nearby.gain.setValueAtTime(strength, t + duration / rate - 0.13);
      nearby.gain.linearRampToValueAtTime(0, t + duration / rate);
      source.connect(nearby).connect(stereo).connect(bus);
      source.start(t, offset, duration);
      nextBreath = t + 0.78;
    },
    reset() {
      nextBreath = 0;
      quietField(ctx.currentTime);
      previous = -1;
      fade(ctx.currentTime);
    },
  };
};
