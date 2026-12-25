import type { DebugTelemetry, TuningLoadout } from '@shared/index';

export interface GameDebugBridge {
  advance(ticks: number): DebugTelemetry;
  getTelemetry(): DebugTelemetry;
  setCameraAngle(angle: string): void;
  startRace(loadout?: Partial<TuningLoadout>): void;
  openGarage(): void;
  startReplay(): void;
  setForcedInput(input: {
    steer?: number;
    throttle?: number;
    spurt?: boolean;
    leanOrDraft?: boolean;
  } | null): void;
  listRivals(): readonly { id: string; name: string; strategy: string; rank: number }[];
}

declare global {
  interface Window {
    __GAME_DEBUG__?: GameDebugBridge;
  }
}
