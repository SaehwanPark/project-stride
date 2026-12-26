import * as THREE from 'three';
import { computeBlendedStrideMeta, GAIT_STRIDE_TABLE } from '@sim/constants';
import { type AthleteFrame, firstStep, launchSeconds } from './athlete-cue';

type Actions = readonly THREE.AnimationClip[];

const cycle = (mixer: THREE.AnimationMixer, clips: Actions, name: string, length: number) => {
  const clip = clips.find((source) => source.name === name);
  const start = clip?.tracks[0]?.times[0];
  if (!clip || start === undefined || clip.duration <= start) return null;
  const action = mixer.clipAction(clip).play();
  const span = clip.duration - start;
  const release = Math.min(0.16, 0.84 / length);
  return (weight: number, phase: number, support: number) => {
    // Both steps meet at the same root phase. Align toe-off as well, so a
    // short stride cannot pull the foot away during a long support interval.
    const step = phase % 0.5;
    const t =
      step <= support
        ? (step * release) / support
        : release + ((step - support) * (0.5 - release)) / (0.5 - support);
    action.time = start + span * (phase - step + t);
    action.weight = weight;
  };
};

export const createStride = (mixer: THREE.AnimationMixer, clips: Actions) => {
  const { jogStrideLen, driveStrideLen, sprintStrideLen } = GAIT_STRIDE_TABLE;
  const push = cycle(mixer, clips, 'Piston', jogStrideLen);
  const drive = cycle(mixer, clips, 'Drive', driveStrideLen);
  const sprint = cycle(mixer, clips, 'Sprint', sprintStrideLen);
  const start = clips.find((source) => source.name === 'Start');
  const initial = start?.tracks[0]?.times[0];
  if (!start || initial === undefined || !push || !drive || !sprint) return null;
  const intro = mixer.clipAction(start).play();
  return ({ cue, speed, phase, runner, time }: AthleteFrame) => {
    const gait = computeBlendedStrideMeta(speed, runner.style);
    const support = Math.min(0.16, 0.84 / gait.strideLen);
    const launch = firstStep(phase);
    const fade =
      cue === 'launch' ? THREE.MathUtils.smoothstep(launch, 1.168, 1.294) : Number(cue === 'run');
    intro.time =
      initial +
      (cue === 'grid'
        ? Math.min(launchSeconds, time)
        : cue === 'launch'
          ? launchSeconds + launch
          : 0);
    intro.weight = 1 - fade;
    push(fade * gait.jog, phase % 1, support);
    drive(fade * gait.runDrive, phase % 1, support);
    sprint(fade * gait.fullSprint, phase % 1, support);
    mixer.update(0);
    return fade;
  };
};
