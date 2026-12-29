import { MathUtils, type Group } from 'three';
import type { AthleteFrame } from '../athlete-cue';
import { morph } from '../rival/channels';
import type { Rhythm } from './rhythm';

const { smoothstep: s } = MathUtils;

// All eyelid, iris and lip changes share one stroke per feature. Reserve
// weight for the rest contour instead of adding multiple full expressions.
export function breath(root: Group) {
  const eyes = morph(root, ['Gaze']),
    mouth = morph(root, ['Mouth', 'Oval']);
  return ({ runner: r, time, cue }: AthleteFrame, beat: Rhythm) => {
    const { look, given, checking, drive, running, spent, after } = beat;
    const wave = (1 - Math.cos(r.breathCount * Math.PI * 2)) * 0.5;
    const cycle = (time + 1.775) % 3.55;
    const blink = s(cycle, 0, 0.055) * (1 - s(cycle, 0.085, 0.155)) * (1 - look.weight);
    const joy = r.finishTick !== null && r.rank === 1 ? s(after, 0.72, 1.68) : 0;
    const waiting = cue === 'grid' ? s(time, 2.46, 4.8) : cue === 'launch' ? 1 - given : 0;
    const normal = (1 - blink) * (1 - joy);
    const watching = normal * look.weight * Math.abs(look.side);
    const racing = normal * running - watching;
    const effort = Math.max(0, racing) * (1 - spent);
    const surprise = look.close * 0.53;
    eyes({
      Read: normal * checking,
      Intent: normal * waiting + effort * drive,
      Steady: effort * (1 - drive) * (0.8 + 0.19 * wave),
      Worry: Math.max(0, racing) * spent,
      LookL: look.side > 0 ? watching * (1 - surprise) : 0,
      LookR: look.side < 0 ? watching * (1 - surprise) : 0,
      Notice: watching * surprise,
      Close: blink,
      Joy: (1 - blink) * joy,
    });
    const gasp = (0.33 + 0.67 * wave) * Math.max(spent, beat.easeOff * 0.84);
    const pressure = running * (1 - surprise) * (1 - joy);
    const fresh = pressure * (1 - gasp);
    const lift = (1 - joy) * (1 - running) * beat.easeOff;
    mouth({
      Inhale: checking * 0.92 + lift * (0.45 + 0.49 * wave),
      Press: waiting + fresh * drive,
      Flow: fresh * (1 - drive) * (0.44 + 0.54 * wave),
      Gasp: pressure * gasp,
      Catch: surprise,
      Glad: joy * (1 - wave),
      Laugh: joy * wave,
    });
    return { eyes: watching * look.side, breath: wave, blink };
  };
}
