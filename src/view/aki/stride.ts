import { MathUtils } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AthleteFrame } from '../athlete-cue';
import { channels, morph, pivot } from '../rival/channels';
import { aki } from './slot';
import { intent, type Intent } from './intent';
import { focus } from './focus';

const { smoothstep } = MathUtils;

function play(glb: GLTF) {
  const clips = channels(glb, aki.takes);
  function pose(m: Intent, time: number) {
    const {
      phase,
      velocity,
      departure,
      ready,
      running,
      flight,
      gather,
      loose,
      look,
      loaded,
      challenge,
      tired,
    } = m;
    // Every running layer receives the same supporting foot. The road
    // solver reads that result before applying the individual rubber pads.
    const air = flight * running;
    const slowing = gather * (1 - flight);
    const free = running - air - slowing;
    const guard = free * challenge;
    const attack = free * (loaded - challenge);
    const base = free * (1 - loaded);
    const worn = base * tired;
    const stride = base - worn;
    const easy = 1 - smoothstep(velocity, 3.57, 6.825);
    const high = smoothstep(velocity, 6.825, 10.5);
    clips.set('Breathe', m.idle, (time % 2.56) / 2.56);
    clips.set('LineUp', m.grid, Math.min(ready, 0.999999));
    clips.set('Leave', m.start, departure);
    clips.set('Reach', air, phase);
    clips.set('Gather', slowing * (1 - loose), phase);
    clips.set('Coast', slowing * loose, phase);
    clips.set('Heavy', worn, phase);
    clips.set('GuardL', look > 0 ? guard : 0, phase);
    clips.set('GuardR', look < 0 ? guard : 0, phase);
    clips.set('Apex', attack, phase);
    clips.set('Easy', stride * easy, phase);
    clips.set('Drive', stride * (1 - easy - high), phase);
    clips.set('Pitch', stride * high, phase);
    clips.apply();
  }
  return { pose, release: clips.release };
}

export function strideAki(glb: GLTF) {
  const root = glb.scene;
  const body = play(glb);
  const core = pivot(root, 'Core'),
    head = pivot(root, 'Head');
  const rib = pivot(root, 'Rib'),
    fringe = pivot(root, 'Fringe');
  const draw = morph(root, ['Amber', aki.eyes, 'Ink']);

  return {
    sample(frame: AthleteFrame) {
      const m = intent(frame);
      const face = focus(frame, m);
      body.pose(m, frame.time);
      const lean = m.running * frame.lean;
      const draft = m.tucked * (1 - m.gather) * m.running;
      const beat = Math.sin(2 * Math.PI * frame.runner.breathCount);
      const breathe = (frame.reduced ? 0.004 : 0.012) * beat * m.running;
      core(0.044 * draft, 0, 0.43 * lean);
      rib(0.029 * draft + breathe, 0.053 * lean, 0.248 * lean);
      head(-0.043 * draft - breathe, -0.041 * lean, -0.439 * lean);
      fringe((frame.reduced ? 0 : 0.026) * m.exit, 0, 0);
      draw(face.weights);
      const { running, ready, exit, challenge, look, gather, loose, tired, phase, flight } = m;
      const { checking, second, exhale } = face;
      return {
        running,
        ready,
        checking,
        second,
        exit,
        challenge,
        look,
        exhale,
        gather,
        coast: gather * loose,
        tired,
        phase,
        flight,
      };
    },
    release: body.release,
  };
}
