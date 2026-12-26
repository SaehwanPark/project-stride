import { MathUtils } from 'three';
import { ZONE_TICKS } from '@shared/index';
import type { AthleteFrame } from './athlete-cue';
import type { Body } from './athlete-body';
import { zoneMotion } from './effort-motion';

const restPose = { sprint: 0, crush: 0, burst: 0, hold: 0, shout: false };
export type Effort = Readonly<typeof restPose>;
export const createEffort = (body: Body) => {
  let sprint = 0,
    prev = -12;
  return (frame: AthleteFrame): Effort => {
    const { mode, runner: r, phase, time, cue } = frame;
    const dt = time - prev;
    prev = time;
    const rest = cue !== 'run' || r.finishTick !== null;
    const full = rest ? 0 : Number(mode === 'last_spurt');
    sprint +=
      (full - sprint) * (rest || dt < 0 || dt > 0.13 ? 1 : 1 - Math.exp(-dt * (full ? 17 : 15)));
    const beat = zoneMotion(r, time);
    const age = r.locomotion.tag === 'zone' ? ZONE_TICKS - r.locomotion.remainingTicks : -1;
    const zone = beat ? 1 - MathUtils.smoothstep(age, ZONE_TICKS - 18, ZONE_TICKS) : 0;
    if (rest || sprint + zone < 0.001) return restPose;
    const crush = (beat?.compression ?? 0) * zone;
    const burst = (beat?.drive ?? 0) * zone;
    const hold = (beat?.release ?? 0) * zone;
    const t = 2 * Math.PI * phase;
    const crank = Math.sin(t + 0.53);
    const drive = Math.cos(t - 0.38);
    const swing = drive * (7 * sprint + 4 * hold);
    const edge = Math.max(0, Math.cos(2 * t - 0.93));
    const flex = crush + 0.42 * sprint * edge;
    body.start();
    body.move(
      0.014 * crank * sprint,
      -0.028 * sprint - 0.066 * flex + 0.031 * burst + 0.008 * hold * edge,
      0.026 * flex + 0.039 * sprint + 0.049 * burst,
    );
    body.pelvis(3 * flex, -swing * 0.65, -2 * crank * sprint);
    body.spine(6 * flex + 3 * sprint - 5 * hold, 1.5 * crank * sprint, 4 * crank * sprint);
    body.chest(
      9 * sprint + 12 * crush - 6 * burst - 11 * hold,
      swing,
      crank * (6 * sprint + 3 * hold),
    );
    body.neck(4 * sprint + 6 * crush - 7 * hold, 0.61 * swing, 4 * crank * sprint);
    body.head(2 * crush - 4 * burst - 5 * hold, -1.6 * crank * sprint, 1.2 * crank * hold);
    const pump = (x: number, limb: typeof body.left) => {
      const swingback = x * Math.cos(t + 1.51);
      const step = x * drive;
      const flare = 8 * sprint + 15 * hold + 6 * burst + 4 * crush;
      limb.shoulder(
        8 * sprint + 5 * crush - 7 * hold,
        swing,
        4 * crank * sprint + x * (3 * crush + 8 * hold + 3 * burst),
      );
      limb.upper(
        12 * sprint * swingback + step * 5 * burst - 6 * hold + 6 * crush,
        4 * drive * sprint + x * (6 * sprint + 6 * hold),
        6 * crank * sprint + x * flare,
      );
      limb.lower(
        12 * sprint * swingback + step * 6 * burst - 4 * hold + 5 * crush,
        2 * drive * sprint + x * (6 * sprint + 11 * hold),
        6 * crank * sprint + x * (5 * sprint + 16 * hold + 7 * burst),
      );
      limb.hand(
        sprint * 7 * swingback - 4 * hold + x * 3 * crush,
        x * 8 * hold,
        4 * crank * sprint + x * 8 * hold,
      );
      limb.thigh(-step * (3 * sprint + 3 * hold + 6 * burst));
      limb.calf(hold * 5 + burst * 5);
      limb.foot();
    };
    pump(1, body.left);
    pump(-1, body.right);
    return { sprint, crush, burst, hold, shout: !!beat?.shout };
  };
};
