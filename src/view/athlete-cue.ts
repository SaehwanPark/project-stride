import type { RunnerSnapshot } from '@shared/index';
import type { CompiledTrack } from '@sim/track-math';
import type { PresentedRunner } from './run-out';

// A pass changes rank, never identity. Resolve each asset and armature
// by its race ID even when another model is unavailable.
export const playerSlot = { id: 'player', asset: '01', model: 'Iseol' } as const;
export const castModels = [
  playerSlot,
  { id: 'rival_1', asset: '02', model: 'Aoi' },
  { id: 'rival_2', asset: '03', model: 'Mina' },
  { id: 'rival_3', asset: '04', model: 'Ren' },
  { id: 'rival_4', asset: '05', model: 'Kai' },
  { id: 'rival_5', asset: '06', model: 'Sora' },
  { id: 'rival_6', asset: '07', model: 'Yuzu' },
  { id: 'rival_7', asset: '08', model: 'Aki' },
] as const;
export type CastSlot = (typeof castModels)[number];
export type AthleteModel = CastSlot['model'];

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
  readonly showcase?: boolean;
  readonly flyingStraight?: Readonly<Record<'left' | 'right', { x: number; z: number }>>;
  readonly treadTransfer?: AthleteFrame['flyingStraight'];
  readonly reduced: boolean;
}

export const launchSeconds = 5.2;

// In the first step speed rises from rest. The square root maps the actual
// distance phase back to the time of the hand-keyed push without moving the root.
export const firstStep = (phase: number) => Math.sqrt(Math.min(1.69, Math.max(0, phase * 2)));
