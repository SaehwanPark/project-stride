import { MathUtils, type Group } from 'three';
import { launchSeconds, type AthleteFrame } from '../athlete-cue';
import { morph, pivot } from '../rival/channels';
import type { Climb } from './ascent';

const { smoothstep, clamp } = MathUtils;

export function glow(root: Group) {
  const eyes = morph(root, ['TeaEyes']);
  const lips = morph(root, ['Breath', 'Peach']);
  return (frame: AthleteFrame, p: Climb) => {
    const { grid, ready, exhale, release, climb, start, running, air, shoulder } = p;
    const glance = grid * smoothstep(ready, 0.12, 0.21) * (1 - smoothstep(ready, 0.41, 0.55));
    const win = Number(frame.runner.rank === 1);
    const blinkTime = grid ? ready * launchSeconds : frame.time + launchSeconds;
    const pulse = (blinkTime + 2.63) % 3.31;
    const blink = 1 - smoothstep(Math.abs(pulse - 0.17), 0.014, 0.094);
    const look = -0.7 * glance + 0.63 * shoulder;
    const smile = 0.91 * grid * (1 - smoothstep(ready, 0.2, 0.5)) + 0.69 * p.idle;
    const drive = start * smoothstep(p.departure, 0, 0.31);
    const focus = (grid - smile * grid + start - drive) * 0.76 + 0.43 * drive;
    const work = (running - air) * (1 - release);
    const strain = p.fatigue * work;
    const clear = Math.abs(shoulder) * (1 - release);
    const arch = climb * (1 - release);
    const puff = 0.22 + 0.57 * exhale;
    const relax = running * release;
    const alert = Math.abs(look) * 0.91;
    // Keep every eye combination inside the authored shapes. Closing the lids
    // must leave a pursed mouth and the jaw movement underneath it intact.
    const expression = {
      lookL: Math.max(0, look),
      lookR: Math.max(0, -look),
      smile: smile * (1 - alert),
      serious: focus * (1 - alert),
      climb: arch * 0.83,
      bound: 0.43 * drive + 0.38 * clear,
      heavy: 0.56 * strain + 0.21 * relax,
      startled: 0.63 * air,
      laugh: 0.71 * win * relax,
      draw: 0.48 * p.race * (1 - release),
    };
    const sum = Object.values(expression).reduce((total, value) => total + value, 0);
    const open = (1 - blink) / Math.max(1, sum);
    const pose: Record<string, number> = { blink };
    for (const [name, weight] of Object.entries(expression)) pose[name] = weight * open;
    eyes(pose);
    const winded = 0.62 * (work - 0.47 * clear) * p.fatigue;
    const breathe = work - winded - 0.47 * clear;
    lips({
      smile,
      serious: focus,
      bound: 0.47 * clear + 0.49 * drive,
      puff: puff * breathe + (1 - win) * 0.42 * relax,
      draw: (1 - puff) * breathe,
      winded,
      laugh: 0.91 * win * relax,
      blow: (1 - win) * 0.48 * relax,
      startled: 0.61 * air,
    });
    return { blink, glance, puff: puff * breathe };
  };
}

export function bends(root: Group) {
  const chest = pivot(root, 'Rib'),
    neck = pivot(root, 'Neck');
  const pairs = ['L', 'R'].map((k) => ({
    braid: pivot(root, 'Braid' + k),
    tail: pivot(root, 'Acorn' + k),
    hem: pivot(root, 'Vent' + k),
    side: k === 'L' ? 1 : -1,
  }));
  return (frame: AthleteFrame, p: Climb) => {
    const bank = clamp(frame.lean, -0.55, 0.55) * p.running;
    const rebound = (frame.reduced ? 0.3 : 1) * Math.exp(-1.71 * p.after) * Math.sin(8.3 * p.after);
    const pitch = p.running * (0.019 * (p.exhale - 0.5) - 0.059 * rebound);
    chest(pitch, 0, 0.1 * bank);
    neck(-0.42 * pitch, 0.031 * p.shoulder, -0.31 * bank);
    for (const part of pairs) {
      part.braid(-0.093 * rebound, 0, -0.22 * bank);
      part.tail(0.184 * rebound, -0.21 * bank, -0.37 * bank);
      part.hem(0, 0.053 * part.side * Math.abs(bank), -0.063 * bank);
    }
  };
}
