import { MathUtils } from 'three';
import type { HairRig, Motion } from './athlete-haircuts';
import type { GarmentWind } from './athlete-hair';
import { hingeSpring } from './isol-spring';

const { clamp, DEG2RAD } = MathUtils;
type Turn = HairRig['left'];

// The knot stays on the head. A common first bend splits into three masses.
// Each spring stores an angle in the local frame of its moving parent.
export const createIsolHair = (rig: HairRig, turn: (name: string) => Turn) => {
  const low = [turn('Lock0'), turn('Lock1'), turn('Lock2')] as const;
  const short = [turn('Fly0'), turn('Fly1')] as const;
  const main = [
    hingeSpring(36, 0.86),
    hingeSpring(30, 0.74),
    hingeSpring(24, 0.65),
    hingeSpring(21, 0.57),
  ] as const;
  const inner = [hingeSpring(32, 0.78), hingeSpring(26, 0.58), hingeSpring(21, 0.61)] as const;
  const light = [hingeSpring(37, 0.62), hingeSpring(29, 0.57)] as const;
  const lateral = hingeSpring(22, 0.64),
    fan = hingeSpring(16, 0.69);
  const silk = (side: 'L' | 'R', d: number, flag: Turn) => {
    const tip = turn('Ribbon' + side),
      loop = turn('Loop' + side),
      wisp = turn('Wisp' + side);
    const start = hingeSpring(34 - 4 * d, 0.59),
      end = hingeSpring(26 - 4 * d, 0.48);
    const curl = hingeSpring(26 + 3 * d, 0.58),
      tendril = hingeSpring(33, 0.73);
    return (motion: Motion, air: GarmentWind, lift: number, fall: number, sideWind: number) => {
      const { flow, swing, kick, pressure, wind } = motion;
      const pull = start(
        lift * 0.62 + fall * 0.56 + swing * 1.08 + d * wind(0.3) * 6 + pressure * 0.19,
        air,
      );
      const angle = end(0.39 * pull + fall * 0.37 + 9 * wind(1.2 + d * 0.5) + kick, air);
      const flutter = curl(0.29 * sideWind + 2 * wind(0.7) * d + kick * 0.42, air);
      // The loop bends only a little. The long V-cut end can turn under it.
      loop(0.14 * pull, 0.1 * sideWind, flutter * d);
      const long = side === 'L';
      flag(
        pull - (long ? 3 : 2),
        -d * ((long ? 15 : 6) + 6 * flow) + 0.47 * sideWind,
        d * (4 + flutter),
      );

      tip(angle - (long ? 5 : 3), sideWind * 0.45 + 3 * d * wind(0.61), flutter + angle * d * 0.33);
      const brush = tendril(5.7 * flow + 0.37 * kick + 0.23 * motion.swing, air);
      wisp(brush, 0.12 * sideWind, d * (1.6 + brush * 0.23) + 0.16 * sideWind);
    };
  };
  const left = silk('L', 1, rig.left),
    right = silk('R', -1, rig.right);
  let lastSpeed = 0,
    lastPitch = 0;
  return (motion: Motion, air: GarmentWind, speed: number, pitch: number) => {
    const { dt, reset, amt, flow, lift, shelter } = air;
    const { wind, swing, kick, drift, pressure, sag, phase, roll } = motion;
    const rate = reset || dt <= 0 ? 0 : amt / dt;
    const acceleration = clamp((speed - lastSpeed) * rate, -9, 10);
    const nod = clamp((lastPitch - pitch) * rate, -126, 126);
    lastSpeed = speed;
    lastPitch = pitch;

    // Relative wind lifts the resting curve. Project gravity in the head
    // frame so the ends fall again as the runner straightens or looks up.
    const fall = -25 * Math.cos(pitch * DEG2RAD) - 0.39 * clamp(pitch, -32, 38);
    const wake = flow * (1 - 0.46 * shelter) * (1 - 0.49 * sag);
    const liftForce = wake * (21 + 6 * lift) + pressure * 0.43 + acceleration * 0.52 + 0.044 * nod;
    const tilt = lateral(drift - 4 * roll * Math.sin(phase), air);
    const spread = fan(tilt * 0.42 + wind(1.47) * 5.7, air);
    const root = main[0](fall * 0.52 + liftForce * 0.62 + swing * 0.53, air);
    const neck = main[1](
      fall * 0.41 + liftForce * 0.37 + 0.19 * root + 0.71 * swing + wind(0.4) * 4,
      air,
    );
    const belly = main[2](
      fall * 0.31 + 0.31 * neck + liftForce * 0.2 + wind(1.66) * 6 + kick * 0.71,
      air,
    );
    const point = main[3](0.56 * belly + liftForce * 0.14 + wind(2.3) * 9 - kick * 0.7, air);
    rig.tail[0](root, -18 + tilt * 0.54, 3);
    rig.tail[1](neck, -11 + spread * 0.53, 2 * wind(0.7));
    rig.tail[2](belly, -4 + tilt * 0.16 + spread * 0.48, -4);
    rig.tail[3](point, 8 + spread * 0.81, wind(2) * 5);
    const loop = inner[0](fall * 0.31 + liftForce * 0.32 + wind(0.8) * 4.8 + 0.63 * swing, air);
    const tuck = inner[1](fall * 0.26 + 0.48 * loop + liftForce * 0.2 + 5.1 * wind(1.49), air);
    low[0](loop, 3 + tilt * 0.32, 2.4 * roll);
    low[1](tuck, -4 + spread * 0.4, wind(1.12) * 4);
    low[2](inner[2](0.41 * tuck + 0.53 * kick + 7 * wind(2.6), air), -2 + spread * 0.63, 0);
    const flick = light[0](fall * 0.28 + liftForce * 0.49 + 0.54 * kick + wind(0.32) * 5, air);
    short[0](flick, -6 + tilt * 0.52, -3);
    short[1](light[1](0.47 * flick - 0.23 * swing + wind(1.68) * 8.1, air), 5 + spread, 2);
    left(motion, air, liftForce, fall, tilt);
    right(motion, air, liftForce, fall, tilt);
  };
};
