import type { CompiledTrack } from '@sim/track-math';
import type { RunnerSnapshot } from '@shared/index';

const fade = (t: number, a: number, b: number) => {
  const x = Math.max(0, Math.min(1, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

// Normalized main-course distance also orders the two branches through each pass.
export const sceneryAt = (track: CompiledTrack, runner: RunnerSnapshot) => {
  const t = runner.progress01 * track.laps - (runner.lap - 1);
  let forest = 0;
  for (const tunnel of track.tunnels) {
    if (tunnel.style !== 'forest_canopy') continue;
    const shade = fade(t, tunnel.startT - 0.012, tunnel.startT + 0.021);
    forest = Math.max(forest, shade * (1 - fade(t, tunnel.endT - 0.021, tunnel.endT + 0.009)));
  }
  const exit = track.tunnels[0]?.endT ?? 0.31;
  const coast =
    track.biome === 'coastal_shrine'
      ? fade(t, exit - 0.013, exit + 0.022) * (1 - fade(t, 0.55, 0.59))
      : track.biome === 'sunset_harbor'
        ? fade(t, exit, 0.29) * (1 - fade(t, 0.68, 0.79))
        : 0;
  return { forest, coast };
};

export const createLandscapeAudio = (ctx: AudioContext, destination: AudioNode) => {
  const layer = (name: string) => {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(destination);
    void fetch(`/assets/audio/${name}.mp3`)
      .then((res) => res.arrayBuffer())
      .then((data) => ctx.decodeAudioData(data))
      .then((buffer) => {
        if (ctx.state === 'closed') return;
        const loop = ctx.createBufferSource();
        loop.loop = true;
        loop.buffer = buffer;
        loop.connect(gain);
        loop.start();
      })
      .catch(() => {
        /* The other layers can still play. */
      });
    return gain.gain;
  };
  const trees = layer('grove');
  const breakers = layer('shore');
  return {
    update(forest: number, coast: number, cut: boolean) {
      trees.setTargetAtTime(0.29 * forest, ctx.currentTime, cut ? 0.012 : 0.16);
      breakers.setTargetAtTime(0.32 * coast, ctx.currentTime, cut ? 0.012 : 0.21);
    },
    reset() {
      for (const param of [trees, breakers]) {
        param.cancelScheduledValues(ctx.currentTime);
        param.setTargetAtTime(0, ctx.currentTime, 0.016);
      }
    },
  };
};
