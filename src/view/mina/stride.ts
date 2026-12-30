import { MathUtils } from 'three';
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { launchSeconds, type AthleteFrame } from '../athlete-cue';
import { lead } from '@sim/physics/foot-placement';
import { bone } from '../rival/bind';
import { channels, pivot } from '../rival/channels';
import { racePace } from '../rival/pace';
import type { Rhythm } from './rhythm';
import { takes } from './slot';

export function stride(glb: GLTF) {
  const motion = channels(glb, takes);
  const pelvis = bone(glb.scene, 'Pelvis');
  const neck = pivot(glb.scene, 'Neck');
  return {
    release: motion.release,
    sample(frame: AthleteFrame, beat: Rhythm) {
      const { phase, time } = frame;
      const { gait, cycle, start, grid, running } = racePace(frame);
      // Passage has a 700 ms hold, then R strike at 1.12 and L at 1.40 s.
      // Its 1.50 s prefix hands off during the first right support.
      const launch =
        phase < 0.5 ? 0.7 + 0.42 * Math.sqrt(2 * phase) : 1.12 + 0.56 * (cycle(0.158 / 0.56) - 0.5);
      const seconds = grid ? 0.7 * MathUtils.clamp(time / launchSeconds, 0, 1) : launch;
      const run = running * (1 - beat.rest);
      const brake = run * Math.max(beat.easeOff, beat.spent * 0.46);
      const bend = (run - brake) * beat.bank;
      const straight = run - brake - bend;
      const race = straight * gait.fullSprint;
      const drive = straight - race;
      const left = beat.turn < 0 ? bend : 0;
      const right = bend - left;
      // Each half-cycle keeps its own authored support and release keys.
      // Sync the pressure interval to the actual stamp before mixing poses.
      const racePhase = cycle((0.08115 * 60) / 26);
      const arc = cycle((0.1035 * 60) / 28);
      motion.set('Passage', grid + start, seconds / 1.5);
      motion.set('Drive', drive, cycle((0.102 * 60) / 28));
      motion.set('Race', race, racePhase);
      motion.set('CornerL', left, arc);
      motion.set('CornerR', right, arc);
      motion.set('Brake', brake, cycle((0.106 * 60) / 28));
      motion.apply();
      // The simulation's strike is farther ahead than the authored support
      // (.342 m Drive, .414 m Race). Bring the moving body over the planted
      // shoe without changing the race position or moving a contact mark.
      const reach = lead(gait.strideLen) - (0.342 + 0.072 * gait.fullSprint);
      const carry =
        frame.track.metric.kind === 'metre'
          ? MathUtils.clamp(reach, 0, 0.05) * MathUtils.smoothstep(frame.speed, 4.8, 7) * run
          : 0;
      pelvis.position.z += carry;
      neck(0, 0.095 * beat.look.side * beat.look.weight, 0);
      return {
        passage: grid + start,
        drive,
        race,
        cornerL: left,
        cornerR: right,
        brake,
        raceSeconds: (racePhase * 26) / 60,
        running: run,
        carry,
      };
    },
  };
}
