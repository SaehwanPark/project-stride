import type { DebugTelemetry, TuningLoadout } from '@shared/index';
import type { DebugPoseOverride } from '@view/runner-view';

export interface GameDebugBridge {
  advance(ticks: number): DebugTelemetry;
  getTelemetry(): DebugTelemetry;
  setCameraAngle(angle: string): void;
  setPoseOverride(override: DebugPoseOverride | null): void;
  spawnFootstepVfx(foot: 'left' | 'right'): void;
  startRace(loadout?: Partial<TuningLoadout>): void;
  openGarage(): void;
  startReplay(full?: boolean): void;
  setForcedInput(input: {
    steer?: number;
    throttle?: number;
    spurt?: boolean;
    leanOrDraft?: boolean;
  } | null): void;
  listRivals(): readonly { id: string; name: string; strategy: string; rank: number }[];
  getLoadedVrmCount(): number;
}

declare global {
  interface Window {
    __GAME_DEBUG__?: GameDebugBridge;
  }
}
