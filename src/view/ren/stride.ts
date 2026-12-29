import { MathUtils, type Group } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { launchSeconds, type AthleteFrame } from '../athlete-cue';
import { bone } from '../rival/bind';
import { channels, morph, pivot } from '../rival/channels';
import { pressure, type Pressure } from './pressure';
import { ren } from './slot';

const { smoothstep: s, clamp } = MathUtils;

function draw(root: Group) {
  const write = morph(root, ['Amethyst', 'Porcelain', 'Voice']);
  return ({ runner: r, time }: AthleteFrame, p: Pressure) => {
    const glance = p.measure * 0.76;
    const blink =
      p.grid * (1 - s(Math.abs(time - 2.12), 0.027, 0.113)) +
      p.running * (1 - s(Math.abs(((time + 0.46) % 4.13) - 2.13), 0.017, 0.094));
    const breathe = 1 - s(Math.abs((r.breathCount % 1) - 0.46), 0.15, 0.45);
    const available = (1 - blink) * (1 - glance);
    const winded = available * 0.73 * Math.max(p.worn, p.brake);
    const effort = (available - winded) * 0.69 * p.push;
    const open = available - winded - effort;
    const focus = Math.max(p.gathering, p.start, p.running * (0.42 + 0.27 * p.air));
    write({
      left: glance * (1 - blink),
      blink,
      winded,
      effort,
      aim: open * focus * 0.78,
      inhale: open * breathe * (1 - 0.78 * focus) * p.running,
      smile: p.idle * 0.23,
    });
    return { glance, blink, winded, effort };
  };
}

function settle(root: Group) {
  const hips = bone(root, 'Pelvis');
  const ribs = pivot(root, 'Rib');
  const neck = pivot(root, 'Neck');
  const bladeL = pivot(root, 'BladeL');
  const bladeR = pivot(root, 'BladeR');
  const fan = pivot(root, 'SkylightTip');
  const fringeL = pivot(root, 'Temple3L');
  const fringeR = pivot(root, 'Temple3R');
  const back = pivot(root, 'GiltTrail');
  return ({ runner, lean, phase }: AthleteFrame, p: Pressure) => {
    const turn = p.running * lean * (1 - 0.59 * p.bend);
    const near = p.shoulder;
    const shift = clamp(runner.lateralVel * 0.0083, -0.037, 0.037);
    hips.position.x -= 0.081 * turn + 0.019 * near + shift * p.running;
    hips.position.y -= 0.031 * Math.abs(turn);
    ribs(0.042 * p.covered * p.running, -0.14 * turn, 0.51 * turn + 0.071 * near);
    neck(
      -0.033 * p.covered * p.running - 0.027 * p.push,
      -0.12 * turn,
      -0.27 * turn - 0.051 * near,
    );
    bladeL(0.054 * Math.max(0, near), -0.087 * Math.max(0, near), 0);
    bladeR(-0.054 * Math.min(0, near), -0.087 * Math.min(0, near), 0);
    const wave = Math.sin(4 * Math.PI * phase - 1.48);
    const wake = p.brake * Math.exp(-2.05 * p.age) * Math.sin(9.32 * p.age);
    const gust = p.air * (0.029 + 0.018 * wave);
    fan(-gust + 0.106 * wake, -0.07 * near, -0.11 * turn);
    fringeL(gust + 0.092 * wake, 0.024 * turn, 0.071 * turn);
    fringeR(gust + 0.092 * wake, -0.024 * turn, 0.071 * turn);
    back(1.42 * gust + 0.154 * wake, 0, -0.073 * turn);
  };
}

export function strideRen(glb: GLTF) {
  const { set, apply, release } = channels(glb, ren.takes);
  const face = draw(glb.scene);
  const cloth = settle(glb.scene);
  return {
    release,
    sample(frame: AthleteFrame) {
      const p = pressure(frame);
      const { gait, running, cycle } = p;
      const at = cycle(0.16);
      set('Idle', p.idle, (frame.time / 3.85) % 1);
      set('Measure', p.grid, frame.time / launchSeconds);
      set('Pitch', p.start, p.departure / 0.84);
      set('Vault', p.flight * running, frame.phase);
      const road = running * (1 - p.flight);
      set('Brace', road * (p.brake - p.coast), at);
      set('Coast', road * p.coast, at);
      const before = road * (1 - p.brake);
      set('Heavy', before * p.worn, at);
      const available = before * (1 - p.worn);
      const bank = 0.77 * p.bend * (1 - 0.38 * p.push);
      set(frame.lean > 0 ? 'CarveR' : 'CarveL', available * bank, at);
      const breakWeight = available * (1 - bank) * p.push;
      set('Break', breakWeight, at);
      const pace = available * (1 - bank) * (1 - p.push);
      set('Trot', pace * gait.jog, at);
      set('Roll', pace * gait.runDrive, at);
      set('Long', pace * gait.fullSprint, at);
      apply();
      cloth(frame, p);
      return {
        running,
        bank,
        breakWeight,
        long: pace * gait.fullSprint,
        measure: p.measure,
        pitch: p.start,
        challenge: p.challenge,
        shoulder: p.shoulder,
        air: p.air,
        brake: p.brake,
        coast: p.coast,
        worn: p.worn,
        ...face(frame, p),
      };
    },
  };
}
