import { Bone, SkinnedMesh, MathUtils, Quaternion, Vector3, type Group } from 'three';
import { type AthleteFrame } from './athlete-cue';
import { swivel, type GarmentWind } from './athlete-hair';

const { clamp, RAD2DEG, smoothstep } = MathUtils;

// Frequency in radians/s. Integrate each link separately so a stopped replay
// never advances the lining, and a seek has no history from the previous pose.
export const hingeSpring = (frequency: number, damping: number) => {
  let angle = 0,
    velocity = 0;
  return (target: number, { dt, reset }: Pick<GarmentWind, 'dt' | 'reset'>) => {
    if (reset) {
      angle = target;
      velocity = 0;
    } else if (dt > 0) {
      const count = Math.ceil(dt * 180);
      const h = dt / count;
      for (let i = 0; i < count; i++) {
        velocity += h * frequency * (frequency * (target - angle) - 2 * damping * velocity);
        angle += h * velocity;
      }
    }
    return angle;
  };
};

export const createIsolKit = (root: Group) => {
  const joint = (name: string) => {
    const b = root.getObjectByName(name);
    if (!(b instanceof Bone)) throw new Error('Missing kit joint ' + name);
    return b;
  };
  const wrap = root.getObjectByName('Flaps');
  if (!(wrap instanceof SkinnedMesh)) throw new Error('Missing pleats');
  const pelvis = joint('Pelvis');
  const bind = pelvis.getWorldQuaternion(new Quaternion());
  const pocket = swivel(joint('Pouch')),
    feather = swivel(joint('Charm')),
    hood = swivel(joint('HoodRoll'));
  const weight = hingeSpring(19, 0.82),
    chain = hingeSpring(24, 0.46),
    collar = hingeSpring(32, 0.74);
  const half = (side: 'L' | 'R', sign: number) => {
    const thigh = joint('Thigh' + side),
      knee = joint('Shin' + side);
    const front = swivel(joint('Pleat' + side)),
      back = swivel(joint('Hem' + side));
    const frontTip = swivel(joint('PleatTip' + side)),
      backTip = swivel(joint('Edge' + side));
    const ribbon = swivel(joint('Cord' + side));
    const down = hingeSpring(46, 0.84),
      up = hingeSpring(38, 0.77);
    const silk = hingeSpring(28 + sign, 0.58),
      piped = hingeSpring(25 + sign, 0.52);
    const fall = hingeSpring(20 + 2 * sign, 0.52);
    const index = wrap.morphTargetDictionary?.['Tuck' + side];
    if (index === undefined || !wrap.morphTargetInfluences) throw new Error('Missing hip fold');
    const folds = wrap.morphTargetInfluences;
    const a = new Vector3(),
      b = new Vector3();
    return (wind: GarmentWind, air: number, bank: number, step: number, acceleration: number) => {
      // Work in the animated pelvis frame. Hip flexion is the lower limit
      // of opening, even at low wind, in a crouch, or with reduced motion.
      pelvis.worldToLocal(thigh.getWorldPosition(a));
      pelvis.worldToLocal(knee.getWorldPosition(b)).sub(a).applyQuaternion(bind);
      const hip = RAD2DEG * Math.atan2(b.z, -b.y);
      const swing = sign * step;
      const rise = Math.max(0, hip - 11) * 0.962;
      folds[index] = smoothstep(hip, 34, 101);
      const trail = Math.max(0, -hip - 12) * 0.84;
      const lift = clamp(down(rise + air * 2.7, wind), rise, rise + 9);
      const flare = Math.max(trail, up(trail + air * (8 + 3 * swing) + acceleration * 0.32, wind));
      const curl = silk(air * (1.5 + 4 * swing) - 0.074 * lift, wind);
      const flutter = piped(0.19 * flare + air * (4.6 - 5 * swing), wind);
      front(-lift, 0.18 * bank, sign * air * 2);
      back(flare, 0.38 * bank - sign * air * 2, sign * air * 3);
      frontTip(-curl, 0.37 * bank, sign * curl * 0.17);
      backTip(flutter, 0.57 * bank, sign * flutter * 0.22);
      const bow = fall(air * (3.8 + 6 * swing) + 0.58 * acceleration, wind);
      ribbon(-Math.max(0, bow), bank * 0.52, sign * bow);
    };
  };
  const left = half('L', 1),
    right = half('R', -1);
  let speed = 0;
  return (frame: AthleteFrame, wind: GarmentWind) => {
    const { dt, amt, flow, reset, shelter, lift } = wind;
    const acceleration = amt * (reset || dt <= 0 ? 0 : clamp((frame.speed - speed) / dt, -10, 10));
    speed = frame.speed;
    const air = amt * flow * (1 - 0.71 * shelter);
    const step = Math.sin(frame.phase * 2 * Math.PI);
    const bank = amt * clamp(frame.lean * 28, -8, 8);
    left(wind, air, bank, step, acceleration);
    right(wind, air, bank, step, acceleration);
    const slump = weight(air * (1.45 + step * 2.62) + acceleration * 0.29, wind);
    const swing = chain(air * (5 - 9 * step) + acceleration * 1.23, wind);
    pocket(slump, 0.14 * bank, -Math.abs(slump));
    feather(swing, 0.65 * bank, 0.45 * bank + Math.abs(swing) * 0.41);
    hood(
      collar(air * (4 + 2 * step) - lift * 1.65 + acceleration * 0.38, wind),
      0.22 * bank,
      0.26 * bank,
    );
  };
};
