import type { AudioLevels } from '@shared/index';
import { createScore } from './score';
import { createLandscapeAudio } from './scenery';
// Briefly narrow only the background when a spatial cue is close to the listener.
// Center uses Web Audio's explicit stereo-to-mono downmix, leaving footfalls untouched.
const createBackdrop = (ctx: AudioContext, destination: AudioNode) => {
  const input = ctx.createGain();
  const wide = ctx.createGain();
  const center = ctx.createGain();
  center.channelCount = 1;
  center.channelCountMode = 'explicit';
  center.gain.value = 0;
  input.connect(wide).connect(destination);
  input.connect(center).connect(destination);
  let packed = false;
  return {
    input,
    narrow(next: boolean) {
      if (next === packed) return;
      packed = next;
      const timeConstant = packed ? 0.05 : 0.28;
      wide.gain.setTargetAtTime(packed ? 0.07 : 1, ctx.currentTime, timeConstant);
      center.gain.setTargetAtTime(packed ? 0.72 : 0, ctx.currentTime, timeConstant);
    },
  };
};

/** One wind source per context. Only the transient bus is replaced on a seek. */
export class RaceMix {
  readonly landscape: ReturnType<typeof createLandscapeAudio>;
  readonly master: GainNode;
  readonly score: ReturnType<typeof createScore>;
  private readonly orchestra: ReturnType<typeof createBackdrop>;
  private readonly ambience: ReturnType<typeof createBackdrop>;
  private readonly fxLevel: GainNode;
  private readonly musicLevel: GainNode;
  private readonly voiceLevel: GainNode;
  private voiceBus: GainNode | null = null;
  private readonly environment: GainNode;
  private readonly wind: GainNode;
  private readonly filter: BiquadFilterNode;
  private bus: GainNode | null = null;
  private cutUntil = 0;

  constructor(readonly ctx: AudioContext) {
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.fxLevel = ctx.createGain();
    this.musicLevel = ctx.createGain();
    this.voiceLevel = ctx.createGain();
    this.fxLevel.connect(this.master);
    this.musicLevel.connect(this.master);
    this.voiceLevel.connect(this.master);
    this.orchestra = createBackdrop(ctx, this.musicLevel);
    this.ambience = createBackdrop(ctx, this.fxLevel);
    this.score = createScore(ctx, this.orchestra.input);
    this.environment = ctx.createGain();
    this.environment.connect(this.ambience.input);
    this.landscape = createLandscapeAudio(ctx, this.environment);
    this.wind = ctx.createGain();
    this.wind.gain.value = 0;
    this.wind.connect(this.environment);

    const noise = ctx.createBuffer(2, ctx.sampleRate * 11, ctx.sampleRate);
    let seed = 0x7d34a6b;
    for (let ch = 0; ch < 2; ch++) {
      const data = noise.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        seed ^= seed << 13;
        seed ^= seed >>> 17;
        seed ^= seed << 5;
        data[i] = seed / 0x80000000;
      }
    }
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.Q.value = -5;
    const rumbleCut = ctx.createBiquadFilter();
    rumbleCut.type = 'highpass';
    rumbleCut.frequency.value = 85;
    source.connect(rumbleCut).connect(this.filter).connect(this.wind);
    source.start();
  }

  narrowBackground(crowded: boolean) {
    this.orchestra.narrow(crowded);
    this.ambience.narrow(crowded);
  }

  get stands(): AudioNode {
    return this.ambience.input;
  }

  get effects(): GainNode {
    if (!this.bus) {
      this.bus = this.ctx.createGain();
      this.bus.connect(this.fxLevel);
    }
    return this.bus;
  }

  get voice(): GainNode {
    if (!this.voiceBus) {
      this.voiceBus = this.ctx.createGain();
      this.voiceBus.connect(this.voiceLevel);
    }
    return this.voiceBus;
  }

  setLevels(levels: AudioLevels, muted: boolean, instant = false) {
    const adjust = (node: GainNode, level: number) => {
      const value = level / 100;
      const now = this.ctx.currentTime;
      if (instant) {
        node.gain.cancelScheduledValues(now);
        node.gain.setValueAtTime(value, now);
      } else node.gain.setTargetAtTime(value, now, 0.008);
    };
    adjust(this.master, muted ? 0 : levels.master);
    adjust(this.voiceLevel, levels.voice);
    adjust(this.musicLevel, levels.music);
    adjust(this.fxLevel, levels.effects);
  }

  rush(speed: number, drafting: boolean, forest = 0, coast = 0): void {
    const strength = Math.min(1.25, speed / 22);
    const t = this.ctx.currentTime;
    const cut = t < this.cutUntil;
    this.landscape.update(forest, coast, cut);
    this.filter.frequency.setTargetAtTime(
      420 + 1800 * strength * (1 - 0.46 * forest + 0.28 * coast),
      t,
      0.14,
    );
    this.wind.gain.setTargetAtTime(
      strength * (drafting ? 0.017 : 0.043) * (1 - 0.26 * forest + 0.13 * coast),
      t,
      cut ? 0.012 : 0.09,
    );
  }

  focus(at: number): void {
    this.score.focus(at);
    const gain = this.environment.gain;
    gain.cancelScheduledValues(at);
    gain.setValueAtTime(1, at);
    gain.linearRampToValueAtTime(0.14, at + 0.1);
    gain.setValueAtTime(0.14, at + 0.32);
    gain.linearRampToValueAtTime(1, at + 0.6);
  }

  reset(): void {
    const t = this.ctx.currentTime;
    this.narrowBackground(false);
    this.cutUntil = t + 0.09;
    this.landscape.reset();
    this.environment.gain.cancelScheduledValues(t);
    this.environment.gain.setValueAtTime(1, t);
    this.wind.gain.cancelScheduledValues(t);
    this.wind.gain.setTargetAtTime(0, t, 0.025);
    // Scheduled tails stay on retired buses even when retry follows immediately.
    for (const retired of [this.bus, this.voiceBus]) {
      if (!retired) continue;
      retired.gain.setTargetAtTime(0, t, 0.006);
      setTimeout(() => retired.disconnect(), 80);
    }
    this.bus = this.voiceBus = null;
  }
}
