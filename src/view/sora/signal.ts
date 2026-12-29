import { MathUtils, type Group } from 'three';
import { pulse } from '../athlete-breath';
import type { AthleteFrame } from '../athlete-cue';
import { morph, pivot } from '../rival/channels';
import type { Tempo } from './pace';

const { smoothstep } = MathUtils;

export function signal(root: Group) {
  const mouth = morph(root, ['Apricot', 'Laughter']);
  const eyes = morph(root, ['Leaf']);
  const rib = pivot(root, 'Rib');
  const head = pivot(root, 'Head');

  return (frame: AthleteFrame, p: Tempo) => {
    const { runner, time } = frame;
    const { grid, ready, running, idle, start, coast, worn, bank, shoulder } = p;
    // One look at the raised heel. The second breath ends before she sets.
    const heels = grid * pulse(ready, 0.042, 0.168, 0.294);
    const first = grid * pulse(ready, 0.211, 0.316, 0.411);
    const second = grid * pulse(ready, 0.453, 0.562, 0.693);
    const grin = grid * (1 - smoothstep(ready, 0.071, 0.221));
    const close = grid * pulse(ready, 0.366, 0.387, 0.405);
    const blink = close + (idle + running) * pulse((time + 0.71) % 3.114, 2.57, 2.65, 2.74);
    const count = runner.breathCount % 1;
    const breath = pulse(count, 0.04, 0.231, 0.45) + 0.59 * pulse(count, 0.51, 0.7, 0.91);
    const launch = start * smoothstep(p.departure, 0.023, 0.37);
    const check = Math.abs(shoulder) * 0.63;
    const ease = running * coast;
    const after = ease * Number(runner.rank === 1);
    const pull = Math.max(0, running - check - ease);
    const pant = pull * worn * (0.43 + 0.49 * breath);
    const puff = (pull - pant) * (0.16 + 0.36 * p.effort) * breath;
    const pose = {
      grin: 0.88 * grin + 0.65 * after,
      smile: 0.62 * idle,
      puff: first * 0.64 + second * 0.85 + puff,
      intent: grid * smoothstep(ready, 0.612, 0.894) * (1 - second) + start - launch,
      rush: launch + (pull - pant - puff) * (0.43 + 0.48 * p.effort),
      pant: pant + (ease - after) * (0.47 + 0.33 * breath),
      stern: check,
    };
    mouth(pose);
    const open = 1 - blink;
    const glance = open * 0.74 * p.glance;
    eyes({
      blink,
      heels: heels * open,
      left: Math.max(0, glance),
      right: Math.max(0, -glance),
      smile: pose.smile * open,
      puff: pose.puff * open,
      rush: pose.rush * open,
      stern: pose.stern * open,
      intent: pose.intent * open,
      pant: pose.pant * open,
    });
    const exhale = 0.72 * first + second + running * breath;
    rib(0.026 * exhale + 0.31 * runner.slope * running, 0, bank * 0.33);
    head(0.057 * heels - 0.043 * after, 0.069 * glance - bank * 0.31, -0.54 * bank);
    return { heels, first, second, blink, breath, exhale };
  };
}
