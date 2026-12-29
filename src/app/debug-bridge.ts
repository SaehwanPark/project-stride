import type { DebugTelemetry, TuningLoadout } from '@shared/index';
import type { SceneVisualTelemetry } from '@view/scene';
import type { DebugPoseOverride } from '@view/runner-view';

export interface GameDebugBridge {
  advance(ticks: number): DebugTelemetry;
  getTelemetry(): DebugTelemetry;
  setCameraAngle(angle: string, focusId?: string): void;
  inspectRival(id: string): (SceneVisualTelemetry & {
    speed: number;
    s: number;
    d: number;
    rank: number;
  }) | null;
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
