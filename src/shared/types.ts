import type {
  BranchId,
  Meters,
  MetersPerSec,
  Radians,
  Ratio01,
  RunnerId,
  ShoeId,
  SkillId,
  StageId,
  Stamina,
  Tick,
} from './branded';

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export const ALL_SURFACES = [
  'asphalt',
  'dirt',
  'turf',
  'shallow_water',
  'stairs',
] as const;

export type SurfaceType = (typeof ALL_SURFACES)[number];
export type SurfaceTable<T> = Readonly<Record<SurfaceType, T>>;

export type StyleTag = 'pitch' | 'stride' | 'balanced';

export type RunningStyle =
  | {
      readonly tag: 'pitch';
      readonly cadenceBonus: number;
      readonly cornerGripBonus: number;
    }
  | {
      readonly tag: 'stride';
      readonly topSpeedBonus: number;
      readonly downhillAccelBonus: number;
    }
  | { readonly tag: 'balanced' };

export type RivalStrategy =
  | 'front_runner'
  | 'pace_chaser'
  | 'late_surger'
  | 'end_closer';

export interface ShoeSpec {
  readonly id: ShoeId;
  readonly nameKo: string;
  readonly nameEn: string;
  readonly weightKg: number;
  readonly staminaEfficiency: number;
  readonly descriptionKo: string;
  readonly surfaceGrip: SurfaceTable<number>;
}

export type SkillTrigger =
  | { readonly tag: 'uphill' }
  | { readonly tag: 'downhill' }
  | { readonly tag: 'surface'; readonly surface: SurfaceType }
  | { readonly tag: 'final_stretch'; readonly progressMin: Ratio01 }
  | { readonly tag: 'corner_exit' }
  | { readonly tag: 'drafting_burst' };

export interface SkillSpec {
  readonly id: SkillId;
  readonly nameKo: string;
  readonly nameEn: string;
  readonly cost: number;
  readonly descriptionKo: string;
  readonly trigger: SkillTrigger;
  readonly speedBonus: number;
  readonly staminaSave: number;
  readonly durationTicks: number;
}

export interface TuningLoadout {
  readonly style: StyleTag;
  readonly shoeId: ShoeId;
  readonly skillIds: readonly SkillId[];
}

export type TuningError =
  | { readonly tag: 'unknown_shoe'; readonly shoeId: string }
  | { readonly tag: 'unknown_skill'; readonly skillId: string }
  | { readonly tag: 'skill_budget_exceeded'; readonly used: number; readonly max: number }
  | { readonly tag: 'duplicate_skill'; readonly skillId: string };

export interface ResolvedStats {
  readonly loadout: TuningLoadout;
  readonly style: RunningStyle;
  readonly shoe: ShoeSpec;
  readonly skills: readonly SkillSpec[];
  readonly skillCostUsed: number;
  readonly skillCostMax: number;
  readonly baseTopSpeed: MetersPerSec;
  readonly accel: number;
  readonly cornerGrip: number;
  readonly staminaMax: Stamina;
  readonly staminaEfficiency: number;
  readonly downhillBonus: number;
  readonly surfaceGrip: SurfaceTable<number>;
  /** Normalized 0..1 ratings for radar chart display. */
  readonly radar: {
    readonly speed: Ratio01;
    readonly accel: Ratio01;
    readonly corner: Ratio01;
    readonly stamina: Ratio01;
    readonly terrain: Ratio01;
  };
}

// Orthogonal locomotion axis (mutually exclusive)
export type LocomotionMode =
  | { readonly tag: 'cruising' }
  | { readonly tag: 'corner_lean'; readonly side: -1 | 1; readonly bankAssist: Ratio01 }
  | { readonly tag: 'last_spurt'; readonly intensity: Ratio01 }
  | { readonly tag: 'zone'; readonly remainingTicks: Tick }
  | { readonly tag: 'bonk'; readonly recoveryTicks: Tick }
  | { readonly tag: 'airborne'; readonly verticalVel: MetersPerSec };

// Orthogonal aerodynamics axis
export type AeroState =
  | { readonly tag: 'clean_air' }
  | { readonly tag: 'drafting'; readonly targetId: RunnerId; readonly charge: Ratio01 }
  | {
      readonly tag: 'slingshot_burst';
      readonly targetId: RunnerId;
      readonly side: -1 | 1;
      readonly remainingTicks: Tick;
    };

export interface InputFrame {
  /** Steering input: -1 (left) .. +1 (right) */
  readonly steer: number;
  /** Throttle input: 0 (coast/brake) .. +1 (full cruise) */
  readonly throttle: number;
  /** Braking / pace drop: 0..1 */
  readonly brake: number;
  /** Left click: spurt / zone activation */
  readonly spurt: boolean;
  /** Right click: corner lean / slipstream lock-on */
  readonly leanOrDraft: boolean;
  /** Optional free-look yaw offset in radians (cosmetic / camera only) */
  readonly lookYaw: Radians;
}

export const SLINGSHOT_TICKS = 105;
export const BONK_TICKS = 150;
export const ZONE_TICKS = 190;
export const ZONE_PUSH_TICK = 13;

export const NEUTRAL_INPUT: InputFrame = {
  steer: 0,
  throttle: 0,
  brake: 0,
  spurt: false,
  leanOrDraft: false,
  lookYaw: 0 as Radians,
};

export type DomainEvent =
  | {
      readonly tag: 'footstep';
      readonly shoeId: ShoeId;
      readonly cycle: number;
      readonly surfaceBoost: boolean;
      readonly pushOff: 'start' | 'slingshot' | 'zone' | null;
      readonly stance: number;
      readonly foot: 'left' | 'right';
      readonly contact: Vec3;
      /** Station at impact. A null route is the untimed run-out. */
      readonly landing?: { readonly branch: BranchId | null; readonly s: number; readonly d: number };
      readonly up: Vec3;
      readonly forward: Vec3;
      readonly runnerId: RunnerId;
      readonly surface: SurfaceType;
      readonly intensity: Ratio01;
      readonly tick: Tick;
    }
  | {
      readonly tag: 'slipstream_locked';
      readonly runnerId: RunnerId;
      readonly targetId: RunnerId;
      readonly tick: Tick;
    }
  | {
      readonly tag: 'draft_lost';
      readonly runnerId: RunnerId;
      readonly tick: Tick;
    }
  | {
      readonly tag: 'slingshot_triggered';
      readonly side: -1 | 1;
      readonly runnerId: RunnerId;
      readonly targetId: RunnerId;
      readonly tick: Tick;
    }
  | {
      readonly tag: 'zone_activated';
      readonly runnerId: RunnerId;
      readonly tick: Tick;
    }
  | {
      readonly tag: 'skill_activated';
      readonly runnerId: RunnerId;
      readonly skillId: SkillId;
      readonly tick: Tick;
    }
  | {
      readonly tag: 'overtake';
      readonly passerId: RunnerId;
      readonly passedId: RunnerId;
      /** Physical relation at the exchange. Absent in the original tour. */
      readonly proximity?: 'near' | 'wide' | 'split';
      readonly newRank: number;
      readonly tick: Tick;
    }
  | {
      readonly tag: 'bonk_triggered';
      readonly runnerId: RunnerId;
      readonly tick: Tick;
    }
  | {
      readonly tag: 'shortcut_entered';
      readonly runnerId: RunnerId;
      readonly branchId: BranchId;
      readonly tick: Tick;
    }
  | {
      readonly tag: 'corner_exit_boost';
      readonly runnerId: RunnerId;
      readonly intensity: Ratio01;
      readonly tick: Tick;
    }
  | {
      readonly tag: 'runner_finished';
      readonly runnerId: RunnerId;
      readonly rank: number;
      readonly finishTick: Tick;
    };

export interface StageRivalPreview {
  readonly strategy: RivalStrategy;
  readonly count: number;
}

export interface StageMeta {
  readonly id: StageId;
  readonly nameKo: string;
  readonly nameEn: string;
  readonly totalLength: Meters;
  readonly elevationGain: Meters;
  readonly laps: number;
  readonly rivalMix: readonly StageRivalPreview[];
}

export const AUDIO_CHANNELS = ['master', 'effects', 'music', 'voice'] as const;
export type AudioChannel = typeof AUDIO_CHANNELS[number];
export type AudioLevels = Readonly<Record<AudioChannel, number>>;
