import { createLandscapeAudio } from './scenery';
/** One wind source per context. Only the transient bus is replaced on a seek. */
export class RaceMix {
  readonly landscape: ReturnType<typeof createLandscapeAudio>;
  readonly master: GainNode;
  private readonly wind: GainNode;
  private readonly filter: BiquadFilterNode;
  private bus: GainNode | null = null;

  constructor(readonly ctx: AudioContext) {
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.landscape = createLandscapeAudio(ctx, this.master);
    this.wind = ctx.createGain();
    this.wind.gain.value = 0;
    this.wind.connect(this.master);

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

  get effects(): GainNode {
    if (!this.bus) {
      this.bus = this.ctx.createGain();
      this.bus.connect(this.master);
    }
    return this.bus;
  }

  rush(speed: number, drafting: boolean, forest = 0, coast = 0): void {
    const strength = Math.min(1.25, speed / 22);
    const t = this.ctx.currentTime;
    this.landscape.update(forest, coast);
    this.filter.frequency.setTargetAtTime(
      420 + 1800 * strength * (1 - 0.46 * forest + 0.28 * coast),
      t,
      0.14,
    );
    this.wind.gain.setTargetAtTime(
      strength * (drafting ? 0.017 : 0.043) * (1 - 0.26 * forest + 0.13 * coast),
      t,
      0.09,
    );
  }

  reset(): void {
    const t = this.ctx.currentTime;
    this.landscape.reset();
    this.wind.gain.cancelScheduledValues(t);
    this.wind.gain.setTargetAtTime(0, t, 0.025);
    if (this.bus) {
      // Scheduled tails stay on a retired bus even if the next race starts immediately.
      this.bus.gain.setTargetAtTime(0, t, 0.006);
      const retired = this.bus;
      this.bus = null;
      setTimeout(() => retired.disconnect(), 80);
    }
  }
}
