import type {
  BranchId,
  Meters,
  MetersPerSec,
  Radians,
  Ratio01,
  RunnerId,
  StageId,
  ShoeId,
  Stamina,
  Tick,
} from './branded';
import type {
  AeroState,
  DomainEvent,
  InputFrame,
  LocomotionMode,
  RivalStrategy,
  SurfaceType,
  TuningLoadout,
  Vec3,
} from './types';

export interface FinishEntry {
  readonly pace: MetersPerSec;
  readonly stridePhase: Radians;
}

/** A landing station belongs to the road under the foot, which may be past a merge. */
export interface TreadGoal {
  readonly branchId: BranchId;
  readonly halfCycle: number;
  readonly s: Meters;
}

/** A full gauge can still be blocked by recovery or require a new press. */
export type ZoneStatus = 'charging' | 'blocked' | 'repress' | 'ready' | 'active';

/** Continuous response to the previous and present loads. These values
 * never modify the aerodynamic, stamina or propulsion state machines. */
export interface StrideLoad {
  readonly shelter: Ratio01;
  readonly accelerate: Ratio01;
  readonly brake: Ratio01;
  /** Delayed upper-body response. Never used to set speed or tread length. */
  readonly brakePosture?: Ratio01;
  readonly spurt: Ratio01;
  readonly fatigue: Ratio01;
  /** Signed carry of a nearby shoulder through the next support. */
  readonly contest?: number;
  /** Signed, fixed-clock gaze and response to a rival regaining ground. */
  readonly look?: number;
  readonly chin?: number;
  readonly chase?: number;
}

export interface RunnerSnapshot {
  readonly shoeId: ShoeId;
  readonly style: TuningLoadout['style'];
  readonly id: RunnerId;
  readonly name: string;
  readonly isPlayer: boolean;
  readonly strategy: RivalStrategy;
  readonly colorHex: number;
  readonly accentHex: number;
  readonly s: Meters;
  /** Additional distance along a separating branch for the displayed stride. */
  readonly pathOffset?: Meters;
  readonly treadGoal?: TreadGoal;
  readonly d: Meters;
  readonly branchId: BranchId;
  readonly progress01: Ratio01;
  readonly speed: MetersPerSec;
  readonly lateralVel: MetersPerSec;
  readonly headingYaw: Radians;
  readonly leanAngle: Radians;
  readonly worldPos: Vec3;
  readonly forward: Vec3;
  readonly up: Vec3;
  readonly right: Vec3;
  readonly bankAngle: Radians;
  readonly slope: number;
  readonly surface: SurfaceType;
  readonly stamina: Stamina;
  readonly staminaMax: Stamina;
  readonly zoneCharge: Ratio01;
  readonly zoneStatus: ZoneStatus;
  readonly locomotion: LocomotionMode;
  readonly aero: AeroState;
  readonly rank: number;
  readonly lap: number;
  readonly finishTick: Tick | null;
  readonly finishEntry?: FinishEntry;
  readonly stridePhase: Radians;
  /** Continuous breath count. The whole part marks a new exhale. */
  readonly breathCount: number;
  readonly recovery: Ratio01;
  readonly strideLoad?: StrideLoad;
  readonly cornerExitBoostTicks: number;
  readonly cornerExitStep: number | null;
  readonly lastContact?: Extract<DomainEvent, { tag: 'footstep' }>;
  readonly activeSkillTicks: Tick;
  readonly activeSkillLabel: string | null;
  readonly groundHeight: Meters;
}

export interface WorldSnapshot {
  readonly tick: Tick;
  readonly elapsedSec: number;
  readonly stageId: StageId;
  readonly totalLength: Meters;
  readonly totalLaps: number;
  readonly raceFinished: boolean;
  readonly runners: readonly RunnerSnapshot[];
  readonly events: readonly DomainEvent[];
}

export interface RunnerResultEntry {
  readonly bibNumber: number;
  readonly remainingMeters: number;
  readonly runnerId: RunnerId;
  readonly name: string;
  readonly isPlayer: boolean;
  readonly strategy: RivalStrategy;
  readonly colorHex: number;
  readonly rank: number;
  readonly finishTick: Tick | null;
  readonly finishTimeSec: number | null;
  readonly progress01: Ratio01;
}

export interface RaceSummary {
  readonly stageId: StageId;
  readonly seed: number;
  readonly playerRank: number;
  readonly playerTimeSec: number | null;
  readonly isNewBest: boolean;
  readonly previousBestSec: number | null;
  readonly overtakeCount: number;
  readonly zoneCount: number;
  readonly shortcutCount: number;
  readonly bonkCount: number;
  readonly standings: readonly RunnerResultEntry[];
}

export interface ReplayTape {
  readonly version: 1;
  readonly stageId: StageId;
  readonly seed: number;
  readonly playerLoadout: TuningLoadout;
  readonly rivalCount: number;
  readonly playerFrames: readonly InputFrame[];
  readonly totalTicks: Tick;
  readonly finalPlayerPos: Vec3;
  readonly finalPlayerRank: number;
  readonly finalPlayerTimeSec: number | null;
  readonly eventTimeline: readonly DomainEvent[];
}

export type CameraCutAngle =
  | 'chase'
  | 'draft_track'
  | 'side_track'
  | 'low_hero'
  | 'helicopter'
  | 'finish_drive'
  | 'finish_photo';

export interface CameraCut {
  readonly startTick: Tick;
  readonly endTick: Tick;
  readonly angle: CameraCutAngle;
  /** Start of an uninterrupted camera move across adjacent caption changes. */
  readonly lensStartTick?: Tick;
  readonly focusRunnerId: RunnerId;
  readonly rivalId?: RunnerId;
  readonly reason: string;
  readonly priority: number;
}

export interface RacePhaseGarage {
  readonly tag: 'garage';
  readonly stageId: StageId;
  readonly loadout: TuningLoadout;
}

export interface RacePhaseCountdown {
  readonly tag: 'countdown';
  readonly remainingTicks: Tick;
  readonly snapshot: WorldSnapshot;
}

export interface RacePhaseRunning {
  readonly tag: 'running';
  readonly snapshot: WorldSnapshot;
}

export interface RacePhaseFinishReview {
  readonly tag: 'finish_review';
  readonly snapshot: WorldSnapshot;
  readonly summary: RaceSummary;
  readonly tape: ReplayTape;
}

export interface RacePhaseFinished {
  readonly tag: 'finished';
  readonly snapshot: WorldSnapshot;
  readonly summary: RaceSummary;
  readonly tape: ReplayTape;
}

export interface RacePhaseBroadcastReplay {
  readonly tag: 'broadcast_replay';
  readonly snapshot: WorldSnapshot;
  readonly tape: ReplayTape;
  readonly playbackTick: Tick;
  readonly cut: CameraCut;
}

export type RacePhase =
  | RacePhaseGarage
  | RacePhaseCountdown
  | RacePhaseRunning
  | RacePhaseFinishReview
  | RacePhaseFinished
  | RacePhaseBroadcastReplay;

export interface DebugVisualMetrics {
  readonly torsoPitchDeg: number;
  readonly cornerRollDeg: number;
  readonly headPitchDeg: number;
  readonly headRollDeg: number;
  readonly headYawDeg: number;
  readonly hipHeightM: number;
  /** Tangent distance from the stamped ball (toe on a riser), including natural roll. */
  readonly footSlideErrorCm: number;
  /** Tangent error of the loaded pad as pressure moves to the tip on the fixed road. */
  readonly supportErrorCm?: number | null;
  readonly supportPoint?: Vec3 | null;
  readonly flightRatio: number;
  readonly isFlight: boolean;
  readonly springWindStrength: number;
  readonly activeClipWeights: {
    readonly jog: number;
    readonly run_drive: number;
    readonly full_sprint: number;
    readonly playbackRate: number;
  };
  readonly contactShadowScale: number;
  readonly contactShadowOpacity: number;
  readonly expressionState: string;
  readonly skirtMaxDeflectionDeg: number;
  readonly toeLWorld: Vec3;
  readonly toeRWorld: Vec3;
  readonly phase01: number;
  readonly screenFrameBottomPct: number;
  readonly screenFrameTopPct: number;
  readonly screenHeightPct: number;
  readonly cameraSwingYawDeg: number;
}

export type RaceEntry = 1 | 2 | 'metre';

export interface CampaignStatus {
  readonly round: RaceEntry | null;
  readonly metreAvailable: boolean;
  readonly recordMismatch: boolean;
  readonly coastAvailable: boolean;
  readonly harborAvailable: boolean;
  readonly unlocked: boolean;
  readonly sessionOnly: boolean;
}

export interface DebugTelemetry {
  readonly stageId: StageId;
  readonly playerLoadout: TuningLoadout;
  readonly bestTimeSec: number | null;
  readonly phase: RacePhase['tag'] | 'paused';
  readonly tick: number;
  readonly elapsedSec: number;
  readonly speedMps: number;
  readonly speedKmh: number;
  readonly stamina: number;
  readonly staminaMax: number;
  readonly zoneCharge: number;
  readonly surface: SurfaceType;
  readonly branchId: string;
  readonly progress01: number;
  readonly rank: number;
  readonly s: number;
  readonly d: number;
  readonly worldPos: Vec3;
  readonly locomotion: string;
  readonly aero: string;
  readonly cameraFov: number;
  readonly cameraAngle: string;
  readonly frameCount: number;
  readonly lastFrameMs: number;
  readonly avgFrameMs: number;
  readonly jsHeapMB: number | null;
  readonly rendererBackend: string;
  readonly recentEvents: readonly string[];
  readonly runnerCount: number;
  readonly musicSources: number;
  readonly arrangement: string;
  readonly activeRivalFootfalls: number;
  readonly visual?: DebugVisualMetrics;
}
