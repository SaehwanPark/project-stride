import { MathUtils } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { sampleTrackAt } from '@sim/track-math';
import { lead } from '@sim/physics/foot-placement';
import { launchSeconds, type AthleteFrame } from '../athlete-cue';
import { bone } from '../rival/bind';
import { channels } from '../rival/channels';
import { racePace } from '../rival/pace';
import { takes } from './slot';

const { smoothstep, clamp } = MathUtils;

export function strideRen(glb: GLTF) {
  const motion = channels(glb, takes);
  const pelvis = bone(glb.scene, 'Pelvis');
  return {
    release: motion.release,
    sample(frame: AthleteFrame) {
      const { runner, phase, time, track } = frame;
      const { velocity, gait, cycle, start, grid, idle, running } = racePace(frame);

      // Passage has both a held set and a final two-foot plant. The race
      // coasts at 3.2 m/s after the line, so never freeze at the finish.
      const settled = idle + running * (1 - smoothstep(velocity, 2.36, 3.13));
      const run = running + idle - settled;
      const passage = grid + start + settled;
      const launch =
        phase < 0.5 ? 38 + 22 * Math.sqrt(phase * 2) : 60 + 37 * (cycle(11 / 37) - 0.5);
      // Brake input can stop a runner off the service road. Transfer from
      // the last valid stamp to Passage's R plant (552), L plant (580)
      // and weight acceptance, instead of holding a jogging frame.
      // At 5.2 m/s² braking, 1.59 m/s leaves 244 mm to travel, matching
      // the source's last right strike. Slow down the last weight shift.
      const plant =
        velocity >= 1.59
          ? 552 - (velocity - 1.59) * 14.1
          : 552 + (1.59 - velocity) * 15 + 5 * (1 - smoothstep(velocity, 0, 0.52));
      const frameNumber = grid
        ? 38 * clamp(time / launchSeconds, 0, 1)
        : start
          ? launch
          : settled
            ? plant
            : 0;
      motion.set('Passage', passage, frameNumber / 615);

      const after = runner.afterLineSec ?? 0;
      const easing = smoothstep(after, 0.08, 0.58);
      const tired = smoothstep(runner.recovery, 0.5, 0.95);
      const jog = run * (1 - smoothstep(velocity, 3.4, 5.8));
      const brake = (run - jog) * Math.max(easing, tired * 0.42);
      // The original passage turns to anatomical left. Positive road
      // curvature calls for its opposing, half-stride-shifted partner.
      const curve =
        track.metric.kind === 'metre' && runner.finishTick === null
          ? sampleTrackAt(track, runner.branchId, runner.s).curvature
          : 0;
      const turn =
        frame.lean +
        0.68 *
          Math.atan((curve * velocity ** 2) / 9.81) *
          (1 - smoothstep(Math.abs(frame.lean), 0.055, 0.3));
      const bend = (run - jog - brake) * smoothstep(Math.abs(turn), 0.018, 0.305);
      const cornerL = turn < 0 ? bend : 0;
      const cornerR = bend - cornerL;
      const straight = run - jog - brake - bend;
      const race = straight * gait.fullSprint;
      const drive = straight - race;
      const racePhase = cycle(4.87 / 27);
      const arc = cycle(5.42 / 28.5);
      motion.set('Jog', jog, cycle(10.65 / 42));
      motion.set('Drive', drive, cycle(6.3 / 30));
      motion.set('Race', race, racePhase);
      motion.set('CornerL', cornerL, arc);
      motion.set('CornerR', cornerR, arc);
      motion.set('Brake', brake, cycle(6.7 / 35));
      motion.apply();

      // M02 plants the forefoot 437 mm ahead on the straight. Carry the
      // body over the game's longer mark without altering world travel.
      const carry =
        track.metric.kind === 'metre'
          ? run * smoothstep(velocity, 4.6, 7.4) * clamp(lead(gait.strideLen) - 0.437, 0, 0.055)
          : 0;
      pelvis.position.z += carry;
      return {
        passage,
        frameNumber,
        drive,
        race,
        raceSeconds: (racePhase * 27) / 60,
        cornerL,
        cornerR,
        brake,
        jog,
        settled,
        running: run,
        carry,
      };
    },
  };
}
