import { ALL_SURFACES, type DomainEvent, type SurfaceType } from '@shared/index';

type Step = Extract<DomainEvent, { tag: 'footstep' }>;

// Original dry foley. Synthesize once per context, keeping transients independent of playback FPS.
const renderSample = (ctx: BaseAudioContext, surface: SurfaceType, variant: number) => {
  const rate = ctx.sampleRate;
  const buffer = ctx.createBuffer(1, Math.ceil(rate * 0.29), rate);
  const data = buffer.getChannelData(0);
  let seed = (variant + 1) * 87311;
  const noise = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
  };
  const pitch = 1 + noise() * 0.075;
  const tone = (hz: number, t: number) => Math.sin(2 * Math.PI * hz * t * pitch);
  let low = 0;
  let grit = 0;
  let energy = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate;
    const white = noise();
    low += (white - low) * 0.16;
    if (noise() > 0.996) grit = noise();
    grit *= 0.96;
    const impact = tone(74 + 92 * Math.exp(-t * 56), t) * Math.exp(-t * 53);
    const slap = (low * 1.4 + white * 0.4) * Math.exp(-t * 116);
    let value = impact * 0.48 + slap * 0.34;
    switch (surface) {
      case 'asphalt':
        value += 0.7 * slap + tone(390, t) * 0.24 * Math.exp(-t * 85);
        value += 0.24 * low * Math.exp(-Math.abs(t - 0.045) * 180);
        break;
      case 'dirt':
        value += (0.8 * low + 1.6 * grit) * Math.exp(-t * 21);
        value += grit * Math.exp(-Math.abs(t - 0.087) * 53);
        break;
      case 'turf':
        value = impact * 0.6 + low * Math.exp(-t * 48);
        value += (white - low) * 0.23 * Math.exp(-Math.abs(t - 0.073) * 36);
        break;
      case 'shallow_water':
        value += (low + 0.28 * white) * Math.exp(-t * 14);
        value += tone(350 + t * 2150, t) * 0.21 * Math.exp(-t * 28);
        value += tone(820 + t * 2400, t) * 0.069 * Math.exp(-Math.abs(t - 0.145) * 95);
        break;
      case 'stairs':
        value += (slap * 0.8 + tone(760, t) * 0.16 + tone(1770, t) * 0.09) * Math.exp(-t * 86);
        if (t >= 0.052) value += 0.43 * data[i - Math.floor(rate * 0.052)]!;
        break;
    }
    value *= Math.min(1, t * 1800, (0.29 - t) * 100);
    data[i] = value;
    energy += value * value;
  }
  const gain = 0.048 / Math.sqrt(energy / data.length);
  for (let i = 0; i < data.length; i++) data[i] = data[i]! * gain;
  return buffer;
};

// An asset holds eight 240 ms takes with identical offsets at every sample rate.
// Replace the bank atomically once all takes decode, preserving the dry impact layer.
const hydrateSurface = async (ctx: BaseAudioContext, surface: SurfaceType, base: AudioBuffer[]) => {
  const response = await fetch('/assets/audio/sole-' + surface + '.mp3');
  if (!response.ok) return base;
  const recording = await ctx.decodeAudioData(await response.arrayBuffer());
  const data = recording.getChannelData(0);
  if (data.length < Math.floor(ctx.sampleRate * 1.92) - 1) return base;
  return base.map((dry, index) => {
    const take = ctx.createBuffer(1, dry.length, ctx.sampleRate);
    const out = take.getChannelData(0);
    const layer = dry.getChannelData(0);
    const start = Math.round(index * 0.24 * ctx.sampleRate);
    const end = Math.round((index + 1) * 0.24 * ctx.sampleRate);
    for (let i = 0; i < out.length; i++) {
      const recorded = i + start < end ? (data[i + start] ?? 0) : 0;
      out[i] = recorded + layer[i]! * 0.23;
    }
    return take;
  });
};

export const createFootfalls = (ctx: BaseAudioContext) => {
  const bank = new Map<SurfaceType, AudioBuffer[]>();
  for (const surface of ALL_SURFACES) {
    const dry = Array.from({ length: 8 }, (_, i) => renderSample(ctx, surface, i));
    bank.set(surface, dry);
    if (surface !== 'shallow_water') {
      void hydrateSurface(ctx, surface, dry)
        .then((takes) => bank.set(surface, takes))
        .catch(() => {
          /* The dry bank remains available offline. */
        });
    }
  }
  return (step: Step, output: AudioNode, when: number, volume = 1, pan = 0) => {
    const offset = step.runnerId === 'player' ? 0 : Number(step.runnerId?.slice(-1)) || 0;
    const index = ((step.cycle + offset) % 4) * 2 + (step.foot === 'left' ? 0 : 1);
    const buffer = bank.get(step.surface)?.[index];
    if (!buffer) return;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 0.88 + 0.17 * step.intensity + (index % 2) * 0.023;
    const gain = ctx.createGain();
    gain.gain.value = volume * (0.18 + 0.31 * step.intensity);
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    const sole = ctx.createBiquadFilter();
    sole.type = 'peaking';
    const carbon = step.shoeId === 'aero_carbon';
    const spike = step.shoeId === 'trail_spike';
    const hydro = step.shoeId === 'hydro_runner';
    sole.frequency.value = carbon ? 2800 : spike ? 5100 : hydro ? 540 : 165;
    sole.Q.value = spike ? 2.3 : 0.85;
    sole.gain.value = carbon ? 5 : spike ? 7 : hydro ? 4 : 2;
    source.playbackRate.value *= carbon ? 1.09 : spike ? 0.94 : hydro ? 1.03 : 1;
    // Hard plates rebound once. Studs produce a later high-frequency tap.
    if (carbon || spike || hydro) {
      const echo = ctx.createDelay(0.08);
      echo.delayTime.value = carbon ? 0.019 : spike ? 0.033 : 0.058;
      const rebound = ctx.createGain();
      rebound.gain.value = spike ? 0.57 : carbon ? 0.36 : 0.25;
      const filter = ctx.createBiquadFilter();
      filter.type = hydro ? 'lowpass' : 'highpass';
      filter.frequency.value = hydro ? 650 : spike ? 2100 : 950;
      source.connect(filter).connect(echo).connect(rebound).connect(gain);
    }
    if (step.surface === 'shallow_water' || step.surface === 'stairs') {
      const wet = step.surface === 'shallow_water';
      const reflected = ctx.createDelay(0.135);
      const wall = ctx.createBiquadFilter();
      const tail = ctx.createGain();
      reflected.delayTime.value = wet ? 0.082 : 0.036;
      wall.type = wet ? 'lowpass' : 'highpass';
      wall.frequency.value = wet ? 2300 : 1800;
      tail.gain.value = step.surfaceBoost ? 0.26 : 0.14;
      if (wet) {
        sole.type = 'lowpass';
        sole.frequency.value = hydro ? 4300 : 5300;
        sole.Q.value = 0.35;
      }
      source.connect(reflected).connect(wall).connect(tail).connect(gain);
    }
    source.connect(sole).connect(gain).connect(stereo).connect(output);
    source.start(when);
    return source;
  };
};
