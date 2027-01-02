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

export function strideKai(glb: GLTF) {
  const motion = channels(glb, takes);
  const pelvis = bone(glb.scene, 'Pelvis');
  return {
    release: motion.release,
    sample(frame: AthleteFrame) {
      const { runner, phase, time, track } = frame;
      const { velocity, gait, cycle, start, grid, idle, running } = racePace(frame);

      // Passage has both a held set and a final two-foot plant. The race
      // coasts at 3.2 m/s after the line, so never freeze at the finish.
      const settled = idle + running * (1 - smoothstep(velocity, 1.76, 3.13));
      const run = running + idle - settled;
      const passage = grid + start + settled;
      const launch =
        phase < 0.5 ? 26 + 25.5 * Math.sqrt(phase * 2) : 51.5 + 36.5 * (cycle(9.86 / 36.5) - 0.5);
      // Transfer from the last valid stamp to the authored Passage
      // R plant (476.5), L plant (496), and weight acceptance.
      const plant =
        velocity >= 1.59
          ? 476.5 - (velocity - 1.59) * 14.1
          : 476.5 + (1.59 - velocity) * 12.25 + 44 * (1 - smoothstep(velocity, 0, 0.52));
      const frameNumber = grid
        ? 26 * clamp(time / launchSeconds, 0, 1)
        : start
          ? launch
          : settled
            ? plant
            : 0;
      motion.set('Passage', passage, frameNumber / 540);

      const after = runner.afterLineSec ?? 0;
      const easing = smoothstep(after, 0.08, 0.58);
      const tired = smoothstep(runner.recovery, 0.5, 0.95);
      const jog = run * (1 - smoothstep(velocity, 3.4, 5.8));
      const brake = (run - jog) * Math.max(easing, tired * 0.42);
      // The original Kai passage turns to anatomical left. Positive road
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
      const racePhase = cycle(4.79 / 25.666666);
      const arc = cycle(5.25 / 27.5);
      motion.set('Jog', jog, cycle(7 / 34));
      motion.set('Drive', drive, cycle(5.8 / 29));
      motion.set('Race', race, racePhase);
      motion.set('CornerL', cornerL, arc);
      motion.set('CornerR', cornerR, arc);
      motion.set('Brake', brake, cycle(5.8 / 30));
      motion.apply();

      // M01 has a relatively short landing lead. Carry the
      // body over the game's longer mark without altering world travel.
      const carry =
        track.metric.kind === 'metre'
          ? run * smoothstep(velocity, 4.6, 7.4) * clamp(lead(gait.strideLen) - 0.3, 0, 0.055)
          : 0;
      pelvis.position.z += carry;
      return {
        passage,
        frameNumber,
        drive,
        race,
        raceSeconds: (racePhase * 25.666666) / 60,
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
