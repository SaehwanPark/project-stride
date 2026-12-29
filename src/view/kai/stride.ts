import { MathUtils } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AthleteFrame } from '../athlete-cue';
import { channels, pivot } from '../rival/channels';
import { kai } from './slot';
import { intent } from './intent';
import { exhale } from './exhale';

const { clamp } = MathUtils;

export function strideKai(glb: GLTF) {
  const body = channels(glb, kai.takes);
  const root = glb.scene;
  const breathe = exhale(root);
  const core = pivot(root, 'Core');
  const crest = pivot(root, 'Crest');
  const fall = pivot(root, 'Fall');
  const tips = ['L', 'R'].map((side) => ({
    sign: side === 'L' ? 1 : -1,
    roll: pivot(root, 'Roll' + side),
    ear: pivot(root, 'End' + side),
    cross: pivot(root, 'Strap' + side),
    hem: pivot(root, 'Tail' + side),
  }));

  function sample(frame: AthleteFrame) {
    const p = intent(frame);
    const { runner } = frame;
    const { grid, start, running, air, effort, bank, pass, shoulder, worn, brake, coast } = p;
    const time = p.cycle(0.16);
    const lift = runner.locomotion.tag === 'airborne' ? runner.locomotion.verticalVel : 0;
    body.set('Idle', p.idle, (frame.time / 2.87) % 1);
    body.set('Ready', grid, p.ready);
    body.set('Onset', start, p.departure / 0.84);
    body.set('Float', air, 0.5 - 0.122 * lift);
    body.set('Jog', p.jog, time);
    body.set('Cruise', p.cruise, time);
    body.set('Hunt', p.hunt, time);
    body.set('Overtake', pass, time);
    body.set('Spend', p.spend, time);
    body.set('Settle', brake, time);
    body.set('HoldL', Math.max(0, shoulder), time);
    body.set('HoldR', Math.max(0, -shoulder), time);
    body.apply();
    const face = breathe(frame, p);
    core(clamp(runner.slope, -0.18, 0.18) * 0.36 * running, 0, bank * 0.51);
    // The bound mass stays close to the skull. Wind reaches the free ends
    // beyond the gold band, then the waist. Slow with the actual run-out.
    const draft = runner.aero.tag === 'drafting' ? runner.aero.charge : 0;
    const stream = (0.79 * effort + 0.21 * pass) * (1 - draft * 0.42);
    const phase = frame.phase * 4 * Math.PI;
    const wave = stream * Math.sin(phase - 1.97);
    const cross = clamp(runner.lateralVel * frame.track.metric.scale, -2, 2) * running;
    const toss = (0.062 * air - 0.046 * stream + 0.026 * wave) * (frame.reduced ? 0.35 : 1);
    crest(0.31 * toss, cross * 0.016, -bank * 0.15);
    fall(toss + 0.029 * brake, cross * 0.027, bank * 0.24);
    for (const { sign, roll, ear, hem, cross: strap } of tips) {
      const curl = stream * Math.sin(phase - 2.57 + sign * 0.53);
      roll(0.58 * toss + 0.022 * curl, -sign * 0.017 * wave, -0.026 * cross);
      ear(0.049 * stream + 0.031 * curl, -cross * 0.024, bank * 0.32);
      strap(0.009 * (wave + face.second), 0, sign * 0.012 * pass);
      hem(0.026 * stream + 0.018 * curl, 0.018 * cross, 0.012 * sign * wave);
    }
    return {
      running,
      ready: p.ready,
      start,
      effort,
      pass,
      hunt: p.hunt,
      shoulder,
      challenge: p.challenge,
      worn,
      brake,
      coast,
      air,
      bank,
      stream,
      toss,
      ...face,
    };
  }
  return { sample, release: body.release };
}
