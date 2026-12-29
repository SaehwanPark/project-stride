import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AthleteFrame } from '../athlete-cue';
import { channels } from '../rival/channels';
import { yuzu } from './slot';
import { ascent } from './ascent';
import { bends, glow } from './reaction';

export function strideYuzu(glb: GLTF) {
  const actions = channels(glb, yuzu.takes);
  const move = bends(glb.scene),
    look = glow(glb.scene);
  return {
    sample(frame: AthleteFrame) {
      const p = ascent(frame);
      const { phase, idle, shoulder } = p;
      const rest = (frame.time / 2.68) % 1;
      const left = phase < 0.5;
      actions.set('RestL', left ? idle : 0, rest);
      actions.set('RestR', left ? 0 : idle, rest);
      actions.set('Grid', p.grid, p.ready);
      actions.set('Start', p.start, p.departure);
      actions.set('Easy', p.easy, phase);
      actions.set('Level', p.middle, phase);
      actions.set('Race', p.race, phase);
      actions.set('Climb', p.climb, phase);
      actions.set('ClearL', Math.max(0, shoulder), phase);
      actions.set('ClearR', Math.max(0, -shoulder), phase);
      actions.set('Jump', p.air, phase);
      actions.set('Tired', p.tired, phase);
      actions.set('Brake', p.check, phase);
      actions.apply();
      move(frame, p);
      return { ...p, ...look(frame, p) };
    },
    release: actions.release,
  };
}
