import type { RunnerSnapshot } from '@shared/index';
import type { CompiledTrack } from '@sim/track-math';
import type { PresentedRunner } from './run-out';

// Slot zero belongs to the player. Rivals retain their race slots through all cuts.
export const castModels = ['Iseol', 'Aoi', 'Mina', 'Ren', 'Kai', 'Sora', 'Yuzu', 'Aki'] as const;
export type AthleteModel = (typeof castModels)[number];

export type AthleteCue = 'idle' | 'grid' | 'launch' | 'run';

export interface AthleteFrame {
  readonly track: CompiledTrack;
  readonly field: readonly RunnerSnapshot[];
  readonly runner: PresentedRunner;
  readonly cue: AthleteCue;
  readonly phase: number;
  readonly speed: number;
  readonly time: number;
  readonly dt: number;
  readonly lean: number;
  readonly mode: PresentedRunner['locomotion']['tag'];
  readonly finishDrive?: boolean;
  readonly reduced: boolean;
}

export const launchSeconds = 5.2;

// In the first step speed rises from rest. The square root maps the actual
// distance phase back to the time of the hand-keyed push without moving the root.
export const firstStep = (phase: number) => Math.sqrt(Math.min(1.69, Math.max(0, phase * 2)));
