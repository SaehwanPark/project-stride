import { MathUtils, type Group } from 'three';
import type { AthleteFrame } from '../athlete-cue';
import { morph, pivot } from '../rival/channels';
import type { Intent } from './intent';

const { smoothstep } = MathUtils;
const spot = (x: number, centre: number, width: number) =>
  1 - smoothstep(Math.abs(x - centre), 0.28 * width, width);

export function exhale(root: Group) {
  const draw = morph(root, ['Bronze', 'Honey', 'Smile']);
  const chest = pivot(root, 'Rib');
  const head = pivot(root, 'Head');
  return (frame: AthleteFrame, p: Intent) => {
    const { breath, ready, start, running, grid, idle, effort, bank, shoulder, coast } = p;
    const second = grid * spot(ready, 0.729, 0.128);
    const inhale = grid * spot(ready, 0.502, 0.139);
    const grin = grid * (1 - smoothstep(ready, 0.122, 0.263));
    const first = grid * spot(ready, 0.31, 0.087);
    const breathOut = 0.5 + 0.5 * Math.cos(breath - 0.45);
    const grinAfter = coast * Number(frame.runner.rank === 1);
    const shut =
      grid * spot(ready, 0.412, 0.019) +
      (idle + running) * spot((frame.time + 1.12) % 3.416, 2.97, 0.079);
    const shift = 0.38 * Math.abs(shoulder) * (1 - shut);
    const free = 1 - shut - shift;
    const drive = effort * (1 - coast) * (1 - 0.36 * p.worn);
    const open = running - drive;
    const rest = open * (1 - grinAfter);
    const blow = (0.24 + 0.69 * p.worn) * breathOut;
    const gridRest = Math.max(0, grid - second - grin - first - inhale);
    draw({
      shut,
      left: shoulder > 0 ? shift : 0,
      right: shoulder < 0 ? shift : 0,
      grin: free * (grin + 0.83 * idle + open * grinAfter),
      press: free * first,
      out: free * second,
      set: free * (gridRest + start - p.push),
      drive: free * (p.push + drive * (1 - 0.32 * breathOut)),
      blow: free * rest * blow,
      breath: free * (inhale + rest * (1 - blow) + drive * 0.32 * breathOut),
    });
    chest(0.036 * second + running * 0.012 * Math.cos(breath), 0, bank * 0.19);
    // Look out of the bend and let the eyes lead a nearby shoulder.
    head(0.031 * second - 0.061 * grinAfter, -bank * 0.38 + shoulder * 0.067, -bank * 0.64);
    return { second, inhale, breathOut, shut };
  };
}
