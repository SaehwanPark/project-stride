import { MathUtils } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AthleteFrame } from '../athlete-cue';
import { channels, pivot } from '../rival/channels';
import { sora } from './slot';
import { signal } from './signal';
import { tempo } from './pace';

export function strideSora(glb: GLTF) {
  const body = channels(glb, sora.takes);
  const root = glb.scene;
  const face = signal(root);
  const centre = pivot(root, 'Centre');
  const sides = ['L', 'R'].map((side) => ({
    sign: side === 'L' ? 1 : -1,
    knot: pivot(root, 'Coil' + side),
    mint: pivot(root, 'Mint' + side),
    tip: pivot(root, 'Bud' + side),
    pull: pivot(root, 'Draw' + side),
    hem: pivot(root, 'Hem' + side),
  }));

  function sample(frame: AthleteFrame) {
    const p = tempo(frame);
    const { runner, phase } = frame;
    const { grid, ready, start, running, effort, air, pitch, dash, shoulder, brake, coast, bank } =
      p;
    const f = p.cycle(0.16);
    const left = phase < 0.5;
    const rest = (frame.time / 2.18) % 1;
    body.set('Ready', grid, ready);
    // Key 50 of Pounce is the first right strike, exactly at half a cycle.
    body.set('Pounce', start, p.departure);
    body.set('Tap', p.tap, f);
    body.set('SettleIn', p.settle, f);
    body.set('Pitch', pitch, f);
    body.set('Dash', dash, f);
    body.set('BlockL', Math.max(0, shoulder), f);
    body.set('BlockR', Math.max(0, -shoulder), f);
    body.set('Air', air, phase);
    body.set('Spent', p.spent, f);
    body.set('CheckStep', brake, f);
    body.set('RestL', left ? p.idle : 0, rest);
    body.set('RestR', left ? 0 : p.idle, rest);
    body.apply();
    const signalAt = face(frame, p);
    centre(0, -0.018 * shoulder, 0.48 * bank);
    // The two coils stay tied. A gust reaches the hanging ends later
    // than the sleeve seams. Derive the offset from the same race phase.
    const draft = runner.aero.tag === 'drafting' ? runner.aero.charge : 0;
    const stream = (running + start) * effort * (1 - 0.47 * draft) * (frame.reduced ? 0.3 : 1);
    const sideFlow = MathUtils.clamp(runner.lateralVel * frame.track.metric.scale, -2, 2);
    const cross = stream * sideFlow;
    const turn = 4 * Math.PI * phase;
    const wave = Math.sin(turn - 0.83) * stream;
    for (const { sign, knot, mint, tip, pull, hem } of sides) {
      const tail = Math.sin(turn - 2.11 + sign * 0.39) * stream;
      knot(-0.023 * wave, sign * 0.019 * tail, 0.022 * cross);
      mint(0.051 * stream - 0.032 * wave, 0.013 * cross, 0.023 * sideFlow * stream);
      tip(0.084 * stream - 0.047 * tail, 0.037 * cross, 0.045 * cross - 0.031 * bank);
      pull(0.022 * signalAt.exhale, -sign * 0.025 * shoulder, 0.032 * bank);
      hem(0.015 * wave + 0.011 * dash, 0.008 * cross, sign * 0.021 * tail);
    }
    return {
      ready,
      start,
      running,
      effort,
      air,
      pitch,
      dash,
      shoulder,
      glance: p.glance,
      worn: p.worn,
      spent: p.spent,
      brake,
      coast,
      bank,
      stream,
      ...signalAt,
    };
  }
  return { sample, release: body.release };
}
