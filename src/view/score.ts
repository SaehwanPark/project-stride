import type { RunnerSnapshot } from '@shared/index';

export type ScoreScene = 'garage' | 'countdown' | 'running' | 'broadcast_replay' | 'finish_review' | 'finished' | 'silent';
type Arrangement = ScoreScene | 'launch' | 'final' | 'zone' | 'pass' | 'recovery';
const parts = ['rhythm', 'bass', 'theme'] as const;
const levels: Record<Arrangement, readonly [number, number, number]> = {
  silent: [0, 0, 0],
  countdown: [0.041, 0.05, 0.059],
  garage: [0.046, 0.036, 0.3],
  launch: [0.21, 0.08, 0.14],
  running: [0.15, 0.078, 0.29],
  broadcast_replay: [0.14, 0.077, 0.33],
  final: [0.23, 0.11, 0.46],
  zone: [0.212, 0.109, 0.55],
  pass: [0.089, 0.061, 0.21],
  recovery: [0.041, 0.056, 0.16],
  finish_review: [0.07, 0.055, 0.25],
  finished: [0.06, 0.047, 0.44],
};

/** One shared transport. Mode changes only move the three faders. */
export const createScore = (ctx: AudioContext, output: AudioNode) => {
  const duck = ctx.createGain();
  duck.connect(output);
  const gains = parts.map(() => {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(duck);
    return gain;
  });
  let scene: ScoreScene = 'silent';
  let active: Arrangement = 'silent';
  let sources = 0;
  const load = async (name: string) => {
    const res = await fetch('/assets/audio/stride-' + name + '.mp3');
    if (!res.ok) return null;
    return ctx.decodeAudioData(await res.arrayBuffer());
  };
  void Promise.all(parts.map((part) => load(part).catch(() => null))).then((buffers) => {
    if (ctx.state === 'closed') return;
    const when = ctx.currentTime + 0.06;
    buffers.forEach((buffer, index) => {
      if (!buffer || Math.abs(buffer.duration - 32) > 0.025) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopEnd = 32;
      const volume = ctx.createGain();
      volume.gain.setValueAtTime(0, when);
      volume.gain.linearRampToValueAtTime(1, when + 0.24);
      source.connect(volume).connect(gains[index]!);
      source.start(when);
      sources++;
    });
  });

  const arrange = (next: Arrangement) => {
    if (active === next) return;
    active = next;
    const now = ctx.currentTime;
    const response =
      next === 'pass' || next === 'silent' ? 0.035 : next === 'launch' ? 0.063 : 0.23;
    gains.forEach(({ gain }, i) => {
      gain.cancelScheduledValues(now);
      gain.setTargetAtTime(levels[next][i]!, now, response);
      if (next === 'finished') gain.setTargetAtTime(0, now + 3.2, 0.6);
    });
  };

  return {
    get sources() {
      return sources;
    },
    get arrangement() {
      return active;
    },
    setScene(next: ScoreScene) {
      scene = next;
      duck.gain.cancelScheduledValues(ctx.currentTime);
      duck.gain.setValueAtTime(1, ctx.currentTime);
      arrange(next === 'running' ? 'launch' : next);
    },
    focus(at: number) {
      if (scene === 'finished' || scene === 'finish_review') return;
      duck.gain.cancelScheduledValues(at);
      duck.gain.setValueAtTime(1, at);
      duck.gain.linearRampToValueAtTime(0.14, at + 0.085);
      duck.gain.setValueAtTime(0.14, at + 0.335);
      duck.gain.linearRampToValueAtTime(1, at + 0.61);
    },
    follow(r: RunnerSnapshot, seconds: number) {
      if (scene !== 'running' && scene !== 'broadcast_replay') return;
      if (r.finishTick !== null) arrange('finished');
      else if (r.locomotion.tag === 'zone') arrange('zone');
      else if (r.aero.tag !== 'clean_air') arrange('pass');
      else if (r.locomotion.tag === 'bonk') arrange('recovery');
      else if (r.progress01 >= 0.75) arrange('final');
      else if (seconds < 3.2) arrange('launch');
      else arrange(scene);
    },
  };
};
