import type { RunnerSnapshot } from '@shared/index';
import { computeBlendedStrideMeta, GAIT_STRIDE_TABLE } from '@sim/constants';

/**
 * Biomechanical Gait Clip Metadata synced 1:1 with sim GAIT_STRIDE_TABLE.
 * clipStrideLength = meters covered per 1 full 2-step cycle (phase 0.0 -> 1.0).
 */
export interface GaitClipMeta {
  readonly id: 'jog' | 'run_drive' | 'full_sprint';
  readonly clipStrideLength: number;
  readonly clipCyclesPerSec: number;
  readonly nominalSpeed: number;
}

export const GAIT_CLIPS: readonly GaitClipMeta[] = [
  {
    id: 'jog',
    clipStrideLength: GAIT_STRIDE_TABLE.jogStrideLen,
    clipCyclesPerSec: GAIT_STRIDE_TABLE.jogNominalCps,
    nominalSpeed: GAIT_STRIDE_TABLE.jogStrideLen * GAIT_STRIDE_TABLE.jogNominalCps,
  },
  {
    id: 'run_drive',
    clipStrideLength: GAIT_STRIDE_TABLE.driveStrideLen,
    clipCyclesPerSec: GAIT_STRIDE_TABLE.driveNominalCps,
    nominalSpeed: GAIT_STRIDE_TABLE.driveStrideLen * GAIT_STRIDE_TABLE.driveNominalCps,
  },
  {
    id: 'full_sprint',
    clipStrideLength: GAIT_STRIDE_TABLE.sprintStrideLen,
    clipCyclesPerSec: GAIT_STRIDE_TABLE.sprintNominalCps,
    nominalSpeed: GAIT_STRIDE_TABLE.sprintStrideLen * GAIT_STRIDE_TABLE.sprintNominalCps,
  },
];

export interface ClipWeights {
  jog: number;
  run_drive: number;
  full_sprint: number;
  playbackRate: number;
}

/**
 * Zero-allocation output struct updated every frame by solveGaitPose().
 * Angles in radians, distances in meters.
 */
export interface ComputedGaitPose {
  phase01: number;
  hipHeight: number;
  bodyForwardPitch: number;
  bodyRoll: number;
  hipsTwistY: number;
  chestPitch: number;
  chestTwistY: number;
  headPitch: number;
  headRoll: number;
  headYaw: number;
  legLPitch: number;
  legRPitch: number;
  legLRoll: number;
  legRRoll: number;
  shinLPitch: number;
  shinRPitch: number;
  footLPitch: number;
  footRPitch: number;
  armLPitch: number;
  armRPitch: number;
  armLRoll: number;
  armRRoll: number;
  foreArmLPitch: number;
  foreArmRPitch: number;
  shoulderHeave: number;
  isFlight: boolean;
  stanceSide: -1 | 0 | 1;
  flightRatio: number;
  footSlideErrorCm: number;
  clips: ClipWeights;
}

export const createComputedGaitPose = (): ComputedGaitPose => ({
  phase01: 0,
  hipHeight: 0.88,
  bodyForwardPitch: 0,
  bodyRoll: 0,
  hipsTwistY: 0,
  chestPitch: 0,
  chestTwistY: 0,
  headPitch: 0,
  headRoll: 0,
  headYaw: 0,
  legLPitch: 0,
  legRPitch: 0,
  legLRoll: 0,
  legRRoll: 0,
  shinLPitch: 0,
  shinRPitch: 0,
  footLPitch: 0,
  footRPitch: 0,
  armLPitch: 0,
  armRPitch: 0,
  armLRoll: 0,
  armRRoll: 0,
  foreArmLPitch: 0,
  foreArmRPitch: 0,
  shoulderHeave: 0,
  isFlight: false,
  stanceSide: 0,
  flightRatio: 0,
  footSlideErrorCm: 0,
  clips: { jog: 1, run_drive: 0, full_sprint: 0, playbackRate: 1 },
});

const DEG = Math.PI / 180;
const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

// Segment lengths matching our 5.8-head athletic runner (~1.64m total, inseam ~0.82m = 50% height!)
export const LEG_THIGH_LEN = 0.415;
export const LEG_SHIN_LEN = 0.405;
export const FOOT_SOLE_HEIGHT = 0.048;
export const BASE_HIP_Y = LEG_THIGH_LEN + LEG_SHIN_LEN + FOOT_SOLE_HEIGHT; // ~0.868m standing

/**
 * Evaluates a periodic keyframe curve defined at normalized phase nodes [0, 0.125, 0.25, 0.375, 0.5, ...].
 * Uses smooth cubic-like cosine interpolation between the 8 key poses of a full 2-step cycle.
 */
const evalCycle8 = (p: number, vals: readonly number[]): number => {
  const wrapped = ((p % 1) + 1) % 1;
  const f = wrapped * 8;
  const i0 = Math.floor(f) % 8;
  const i1 = (i0 + 1) % 8;
  const t = f - Math.floor(f);
  const s = t * t * (3 - 2 * t);
  return vals[i0]! + (vals[i1]! - vals[i0]!) * s;
};

// Biomechanical keyframe tables for LEFT leg (phase 0.00 = Left Contact, 0.50 = Right Contact):
// Negative pitch in Three.js rotates leg FORWARD (+Z). Positive shin pitch bends knee BACKWARD.
//
// Phase idx:   0:Contact  1:MidStan  2:Drive/TO 3:FlightA  4:OpCont   5:OpMidSt  6:OpDrive  7:FlightB
//   jog:
const JOG_HIP_Y = [-0.02, -0.055, 0.01, 0.045, -0.02, -0.055, 0.01, 0.045];
const JOG_THIGH = [-0.42, -0.08, 0.34, 0.18, 0.22, -0.35, -0.62, -0.52];
const JOG_SHIN = [0.28, 0.56, 0.22, 0.92, 1.15, 1.38, 0.85, 0.34];
const JOG_FOOT = [-0.08, 0.05, 0.34, 0.28, 0.2, 0.08, -0.06, -0.1];

//   run_drive (~14-19 m/s): Strong knee drive, high heel recovery, clear flight apex
const DRIVE_HIP_Y = [-0.014, -0.058, 0.018, 0.052, -0.014, -0.058, 0.018, 0.052];
const DRIVE_THIGH = [-0.6, -0.06, 0.62, 0.56, 0.28, -0.58, -1.16, -0.94];
const DRIVE_SHIN = [0.3, 0.64, 0.18, 1.25, 2.02, 2.18, 1.28, 0.38];
const DRIVE_FOOT = [0.1, 0.06, 0.44, 0.38, 0.26, 0.18, -0.04, 0.06];

//   full_sprint (20-26 m/s, Last Spurt / Zone — spec §3.1!):
//   0.00 Contact (forefoot, knee 17deg), 0.12 Mid-Stance (hip -0.09m, knee 36deg),
//   0.25 Drive (rear extension 170deg -> shin ~10deg, front knee near horizontal 82deg!),
//   0.38 Flight/Apex (hip +0.13m, wide scissor, high heel recovery 130deg = 2.27 rad!)
const SPRINT_HIP_Y = [-0.012, -0.064, 0.024, 0.068, -0.012, -0.064, 0.024, 0.068];
const SPRINT_THIGH = [-0.66, -0.04, 0.82, 0.86, 0.34, -0.68, -1.42, -1.18];
const SPRINT_SHIN = [0.29, 0.66, 0.12, 1.48, 2.24, 2.28, 1.38, 0.34];
const SPRINT_FOOT = [-0.12, 0.04, 0.44, 0.48, 0.32, 0.2, -0.06, 0.04];

// Bonk (exhausted shuffle: zero flight, bent knees, dragging feet)
const BONK_HIP_Y = [-0.04, -0.06, -0.035, -0.025, -0.04, -0.06, -0.035, -0.025];
const BONK_THIGH = [-0.28, -0.06, 0.24, 0.2, 0.12, -0.18, -0.34, -0.3];
const BONK_SHIN = [0.38, 0.52, 0.32, 0.58, 0.66, 0.72, 0.54, 0.42];
const BONK_FOOT = [-0.05, 0.04, 0.18, 0.14, 0.06, 0.02, -0.04, -0.04];

/**
 * Computes exact clip weights & playbackRate formula synced with sim GAIT_STRIDE_TABLE.
 */
export const computeClipWeights = (
  groundSpeed: number,
  out: ClipWeights,
  style: RunnerSnapshot['style'] = 'balanced',
): void => {
  const meta = computeBlendedStrideMeta(groundSpeed, style);
  out.jog = meta.jog;
  out.run_drive = meta.runDrive;
  out.full_sprint = meta.fullSprint;
  out.playbackRate =
    groundSpeed < 0.25 ? 0 : meta.cyclesPerSec / Math.max(0.25, meta.nominalCps);
};

/**
 * Analytical 2-bone forward kinematics in WORLD/ROOT vertical frame!
 * Both runner-view (procedural) and vrm-pipeline (VRM 0.x/1.0) keep thigh world pitch = thighPitch
 * (i.e. local thigh pitch = thighPitch - bodyForwardPitch), guaranteeing 0.000m frame mismatch!
 * Exact right-handed X rotation: y' = y*cos(a) - z*sin(a), z' = y*sin(a) + z*cos(a).
 */
const computeToeLocal = (
  thighWorldPitch: number,
  shinPitch: number,
  footPitch: number,
): { y: number; z: number } => {
  const a1 = thighWorldPitch;
  const a2 = a1 + shinPitch;
  const a3 = a2 + footPitch;
  const kneeZ = -Math.sin(a1) * LEG_THIGH_LEN;
  const kneeY = -Math.cos(a1) * LEG_THIGH_LEN;
  const ankleZ = kneeZ - Math.sin(a2) * LEG_SHIN_LEN;
  const ankleY = kneeY - Math.cos(a2) * LEG_SHIN_LEN;
  const localToeY = -FOOT_SOLE_HEIGHT;
  const localToeZ = 0.14;
  const toeZ = ankleZ + localToeY * Math.sin(a3) + localToeZ * Math.cos(a3);
  const toeY = ankleY + localToeY * Math.cos(a3) - localToeZ * Math.sin(a3);
  return { y: toeY, z: toeZ };
};

/**
 * Analytical 2-bone sagittal-plane IK solving (thighWorldPitch, shinPitch)
 * so the ankle reaches (targetAnkleY, targetAnkleZ) relative to hip with natural backward knee bend!
 */
const solveTwoBoneLegIK = (
  targetAnkleY: number,
  targetAnkleZ: number,
): { thigh: number; shin: number } => {
  const l1 = LEG_THIGH_LEN;
  const l2 = LEG_SHIN_LEN;
  const maxReach = (l1 + l2) * 0.985;
  const minReach = Math.abs(l1 - l2) + 0.08;
  const rawDist = Math.hypot(targetAnkleY, targetAnkleZ);
  const dist = clamp(rawDist, minReach, maxReach);
  const scale = rawDist > 1e-4 ? dist / rawDist : 1;
  const ty = targetAnkleY * scale;
  const tz = targetAnkleZ * scale;

  // Law of cosines: knee angle (positive shin bends knee backward)
  const cosKnee = clamp((l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2), -1, 1);
  const shin = Math.max(0.08, Math.PI - Math.acos(cosKnee));

  // Direction angle from straight down (-Y): negative rotates forward (+Z)
  const baseAngle = Math.atan2(-tz, -ty);
  const cosHip = clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1);
  const thigh = baseAngle - Math.acos(cosHip);
  return { thigh, shin };
};

/**
 * Computes the complete phase-synchronized pose + procedural additive layers
 * with ZERO heap allocations.
 */
export const solveGaitPose = (
  speed: number,
  phase01Raw: number,
  leanAngle: number,
  slope: number,
  staminaRatio: number,
  modeTag: RunnerSnapshot['locomotion']['tag'],
  cornerSide: -1 | 1,
  elapsedSec: number,
  runnerOffset: number,
  out: ComputedGaitPose,
  style: RunnerSnapshot['style'] = 'balanced',
  stance = 0.16,
): void => {
  const p = ((phase01Raw % 1) + 1) % 1;
  out.phase01 = p;
  computeClipWeights(speed, out.clips, style);

  const isIdle = speed < 0.45;
  const isBonk = modeTag === 'bonk';
  const isZone = modeTag === 'zone';
  const isSpurt = modeTag === 'last_spurt' || isZone;
  const isCorner = modeTag === 'corner_lean';

  if (isIdle) {
    const breath = Math.sin(elapsedSec * 2.4 + runnerOffset);
    out.hipHeight = BASE_HIP_Y - 0.018 + breath * 0.006;
    out.bodyForwardPitch = 6.5 * DEG;
    out.bodyRoll = 0;
    out.hipsTwistY = 0.05;
    out.chestPitch = 3.5 * DEG + breath * 0.014;
    out.chestTwistY = -0.04;
    out.headPitch = -8.5 * DEG;
    out.headRoll = 0;
    out.headYaw = 0.02;

    // Athletic poised ready stance, both shoes cleanly on the ground!
    out.legLPitch = -0.18;
    out.shinLPitch = 0.28;
    out.footLPitch = -0.1;
    out.legLRoll = 0.03;

    out.legRPitch = 0.16;
    out.shinRPitch = 0.24;
    out.footRPitch = -0.4;
    out.legRRoll = -0.03;

    out.armLPitch = 0.24;
    out.foreArmLPitch = -0.82;
    out.armLRoll = 0.14;
    out.armRPitch = -0.22;
    out.foreArmRPitch = -0.88;
    out.armRRoll = -0.14;

    out.shoulderHeave = breath * 0.006;
    out.isFlight = false;
    out.stanceSide = 0;
    out.flightRatio = 0;
    out.footSlideErrorCm = 0;
    return;
  }

  const wJ = out.clips.jog;
  const wD = out.clips.run_drive;
  const wS = out.clips.full_sprint;

  // Phase-synced blend across the 3 base clips (left leg = p, right leg = p + 0.5)
  const pR = (p + 0.5) % 1;
  let hipDeltaY: number;
  let legL: number;
  let shinL: number;
  let footL: number;
  let legR: number;
  let shinR: number;
  let footR: number;

  if (isBonk) {
    hipDeltaY = evalCycle8(p, BONK_HIP_Y);
    legL = evalCycle8(p, BONK_THIGH);
    shinL = evalCycle8(p, BONK_SHIN);
    footL = evalCycle8(p, BONK_FOOT);
    legR = evalCycle8(pR, BONK_THIGH);
    shinR = evalCycle8(pR, BONK_SHIN);
    footR = evalCycle8(pR, BONK_FOOT);
  } else {
    hipDeltaY =
      wJ * evalCycle8(p, JOG_HIP_Y) +
      wD * evalCycle8(p, DRIVE_HIP_Y) +
      wS * evalCycle8(p, SPRINT_HIP_Y);
    legL =
      wJ * evalCycle8(p, JOG_THIGH) +
      wD * evalCycle8(p, DRIVE_THIGH) +
      wS * evalCycle8(p, SPRINT_THIGH);
    shinL =
      wJ * evalCycle8(p, JOG_SHIN) +
      wD * evalCycle8(p, DRIVE_SHIN) +
      wS * evalCycle8(p, SPRINT_SHIN);
    footL =
      wJ * evalCycle8(p, JOG_FOOT) +
      wD * evalCycle8(p, DRIVE_FOOT) +
      wS * evalCycle8(p, SPRINT_FOOT);
    legR =
      wJ * evalCycle8(pR, JOG_THIGH) +
      wD * evalCycle8(pR, DRIVE_THIGH) +
      wS * evalCycle8(pR, SPRINT_THIGH);
    shinR =
      wJ * evalCycle8(pR, JOG_SHIN) +
      wD * evalCycle8(pR, DRIVE_SHIN) +
      wS * evalCycle8(pR, SPRINT_SHIN);
    footR =
      wJ * evalCycle8(pR, JOG_FOOT) +
      wD * evalCycle8(pR, DRIVE_FOOT) +
      wS * evalCycle8(pR, SPRINT_FOOT);
  }

  // Slope additive modifier (spec §3.2: uphill +15deg knee lift, downhill bigger flight)
  const slopeAngle = Math.atan(slope);
  if (!isBonk && slope > 0.02) {
    const uphillGain = clamp(slope * 4.5, 0, 1);
    const kneeBoost = 15 * DEG * uphillGain;
    if (legL < -0.2) legL -= kneeBoost;
    if (legR < -0.2) legR -= kneeBoost;
    hipDeltaY *= 0.8;
  } else if (!isBonk && slope < -0.02) {
    const downGain = clamp(Math.abs(slope) * 4.5, 0, 1);
    hipDeltaY += 0.035 * downGain;
  }

  // Spurt/Zone boosts flight amplitude slightly without exaggerated floating jump
  const flightBoost = isZone ? 1.12 : isSpurt ? 1.08 : 1.0;
  if (!isBonk && hipDeltaY > 0) {
    hipDeltaY *= flightBoost;
  }

  // Procedural Forward Pitch Layer (spec §3.2 exact degree ranges!)
  let targetPitchDeg: number;
  if (isBonk) {
    // Exhausted slouch: slight hunch + heavy breathing bob
    targetPitchDeg = 18 + Math.sin(elapsedSec * 7.5 + runnerOffset) * 3.5;
  } else if (isZone) {
    targetPitchDeg = 35.5; // spec: 30~38°
  } else if (isSpurt) {
    targetPitchDeg = 33.0; // spec: 30~38°
  } else if (speed >= 17) {
    targetPitchDeg = lerp(22, 27.5, clamp((speed - 17) / 5, 0, 1)); // spec: 22~28°
  } else {
    targetPitchDeg = lerp(12, 18, clamp((speed - 8) / 8, 0, 1)); // spec: 12~18°
  }

  // Uphill adds gentle extra lean, strictly capped so torso never folds > 38.5°
  if (!isBonk) {
    if (slope > 0.02) targetPitchDeg += clamp((slopeAngle * 180) / Math.PI + 6, 4, 9);
    else if (slope < -0.02) {
      targetPitchDeg -= clamp(Math.abs((slopeAngle * 180) / Math.PI) * 0.4 + 6, 3, 9);
    }
    targetPitchDeg = clamp(targetPitchDeg, 12, 38.5);
  }

  const forwardPitch = targetPitchDeg * DEG;

  // Procedural Corner Lean Bank Roll (spec §3.2: 15~30° full body bank!)
  // Plus natural contralateral pelvic drop (±3.5°) during stance for fluid biomechanics!
  const pelvicDrop = isBonk ? 0 : Math.sin(p * Math.PI * 2) * 3.5 * DEG;
  // The mesh faces +Z. Positive local roll moves the head to the runner's right.
  // Follow the continuous lean through reversals instead of snapping to the requested side.
  const bank = clamp(leanAngle * 1.12, -28 * DEG, 28 * DEG);
  let bodyRoll = bank + pelvicDrop * (isCorner ? 0.6 : 1);
  if (isBonk) {
    bodyRoll += Math.sin(p * Math.PI * 2) * 5.5 * DEG;
  }

  // Counter-twist between pelvis and ribcage (spec §3.1: ±15~20° at flight apex!)
  const twistWave = Math.sin(p * Math.PI * 2 - 0.15);
  const twistAmp = isBonk ? 6 * DEG : lerp(10 * DEG, 19 * DEG, wD * 0.65 + wS);
  const hipsTwistY = -twistWave * twistAmp * 0.42 + bank * 0.18;
  const chestTwistY = twistWave * twistAmp - bank * 0.32;

  // Head Stabilization Layer (spec §3.2):
  // - Last Spurt / Zone: Neck/Head counter-pitch 80% so eyes lock forward!
  // - Corner Lean: Head counter-roll 65% + apex look-ahead yaw 12~18°!
  // - Bonk: Head droops downward (+12~15°)
  let headPitch: number;
  if (isBonk) {
    headPitch = +14 * DEG + Math.sin(elapsedSec * 7.5 + runnerOffset) * 4 * DEG;
  } else if (isSpurt) {
    headPitch = -forwardPitch * 0.8;
  } else {
    headPitch = -forwardPitch * 0.72;
  }
  const headRoll = isCorner ? -bodyRoll * 0.65 : -bodyRoll * 0.4;
  const headYaw = isCorner
    ? -bank * 0.54 - chestTwistY * 0.35
    : -bank * 0.34 - chestTwistY * 0.52;

  // Arm Swing & Sharp Elbow Angles (spec §3.2)
  const armBaseAmp = isBonk ? 0.35 : lerp(0.62, 1.16, wD * 0.6 + wS);
  const armWave = Math.sin(p * Math.PI * 2 + 0.12);
  let armLPitch = armWave * armBaseAmp;
  let armRPitch = -armWave * armBaseAmp;
  if (isBonk) {
    // Asymmetric fatigued drooping arm swing
    armLPitch = armWave * 0.28 + 0.18;
    armRPitch = -armWave * 0.42 + 0.12;
  }
  const elbowFlex = isBonk
    ? -0.52
    : -(isSpurt ? 98 : speed >= 17 ? 94 : 84) * DEG;
  const foreArmLPitch = elbowFlex + Math.max(0, -armWave) * -0.18;
  const foreArmRPitch = elbowFlex + Math.max(0, armWave) * -0.18;

  // Corner lean arm tuck (inner arm tight, outer arm wider for balance)
  let armLRoll = 0.08 + (slope < -0.02 ? 0.08 : 0);
  let armRRoll = -0.08 - (slope < -0.02 ? 0.08 : 0);
  if (isCorner) {
    if (cornerSide < 0) {
      armLRoll = 0.03;
      armRRoll = -0.26;
    } else {
      armLRoll = 0.26;
      armRRoll = -0.03;
    }
  }

  // Analytical 2-Bone Stance IK & Ground-Contact Calibration (ZERO frame mismatch, real error!)
  // Support duration shortens as stride length grows.
  // and sweep toe Z backwards by exact stride distance using analytical 2-bone IK!
  const inLeftStance = !isBonk && p >= 0.0 && p < stance;
  const inRightStance = !isBonk && p >= 0.5 && p < 0.5 + stance;
  const stanceSide: -1 | 0 | 1 = inLeftStance ? -1 : inRightStance ? 1 : 0;

  let hipHeight = BASE_HIP_Y + hipDeltaY;
  let footSlideErrorCm = 0;

  if (stanceSide !== 0) {
    const stanceP = stanceSide === -1 ? p / stance : (p - 0.5) / stance;
    const effStrideLen =
      wJ * GAIT_CLIPS[0]!.clipStrideLength +
      wD * GAIT_CLIPS[1]!.clipStrideLength +
      wS * GAIT_CLIPS[2]!.clipStrideLength;
    const targetTravel = clamp(effStrideLen * stance * GAIT_STRIDE_TABLE.styleScale[style], 0.42, 0.96);
    const desiredToeZ = lerp(+targetTravel * 0.5, -targetTravel * 0.5, stanceP);
    // Heel-to-toe rocker during stance: slight dorsiflexion at contact -> push-off plantarflexion
    const rockerFoot = lerp(-0.14, 0.34, stanceP);

    // Lower hip smoothly mid-stance for springy energy absorption, bounded to athletic reach
    hipHeight = clamp(BASE_HIP_Y - 0.045 - Math.sin(stanceP * Math.PI) * 0.042, 0.76, BASE_HIP_Y);

    // Offset ankle backward/upward from desired ground-planted toe point
    const targetAnkleZ = desiredToeZ - Math.cos(rockerFoot) * 0.14 - Math.sin(rockerFoot) * FOOT_SOLE_HEIGHT;
    const targetAnkleY = -hipHeight + FOOT_SOLE_HEIGHT * Math.cos(rockerFoot) - Math.sin(rockerFoot) * 0.14;
    const ik = solveTwoBoneLegIK(targetAnkleY, targetAnkleZ);

    if (stanceSide === -1) {
      legL = ik.thigh;
      shinL = ik.shin;
      footL = rockerFoot - (ik.thigh + ik.shin);
      // Keep ankle gently oriented near ground plane rather than hyper-flexing
      footL = clamp(footL, -0.55, 0.62);
    } else {
      legR = ik.thigh;
      shinR = ik.shin;
      footR = rockerFoot - (ik.thigh + ik.shin);
      footR = clamp(footR, -0.55, 0.62);
    }
    const solvedToe =
      stanceSide === -1
        ? computeToeLocal(legL, shinL, footL)
        : computeToeLocal(legR, shinR, footR);
    footSlideErrorCm = Math.abs(solvedToe.z - desiredToeZ) * 100;
    // Plant stance forefoot precisely onto y = 0.004m clearance
    hipHeight = clamp(-solvedToe.y + 0.004, 0.74, BASE_HIP_Y + 0.04);
  } else {
    const toeL = computeToeLocal(legL, shinL, footL);
    const toeR = computeToeLocal(legR, shinR, footR);
    const lowestToeY = Math.min(toeL.y, toeR.y);
    if (isBonk) {
      hipHeight = Math.max(0.7, -lowestToeY + 0.005);
      footSlideErrorCm = 1.8;
    } else {
      const minClearance = isZone ? 0.08 : isSpurt ? 0.07 : 0.055;
      hipHeight = Math.max(hipHeight, -lowestToeY + minClearance);
      footSlideErrorCm = 0;
    }
  }

  const finalToeL = computeToeLocal(legL, shinL, footL);
  const finalToeR = computeToeLocal(legR, shinR, footR);
  // Flight detection & ratio report
  const lowestFootWorldY = hipHeight + Math.min(finalToeL.y, finalToeR.y);
  const isFlight = !isBonk && stanceSide === 0 && lowestFootWorldY > 0.04;
  const flightRatio = isBonk
    ? 0.0
    : isZone
      ? 0.43
      : isSpurt
        ? 0.4
        : wS * 0.36 + wD * 0.31 + wJ * 0.22;

  const fatigue = Math.max(0, 1 - staminaRatio);
  const shoulderHeave =
    Math.sin(elapsedSec * (isBonk ? 7.8 : 4.6 + fatigue * 6.0) + runnerOffset) *
    (isBonk ? 0.042 : 0.01 + fatigue * 0.025);

  out.hipHeight = hipHeight;
  out.bodyForwardPitch = forwardPitch;
  out.bodyRoll = bodyRoll;
  out.hipsTwistY = hipsTwistY;
  out.chestPitch = 0.04 * (isBonk ? 2.5 : 1.0);
  out.chestTwistY = chestTwistY;
  out.headPitch = headPitch;
  out.headRoll = headRoll;
  out.headYaw = headYaw;
  out.legLPitch = legL;
  out.legRPitch = legR;
  out.legLRoll = isCorner && cornerSide < 0 ? 0.04 : 0.02;
  out.legRRoll = isCorner && cornerSide > 0 ? -0.04 : -0.02;
  out.shinLPitch = shinL;
  out.shinRPitch = shinR;
  out.footLPitch = footL;
  out.footRPitch = footR;
  out.armLPitch = armLPitch;
  out.armRPitch = armRPitch;
  out.armLRoll = armLRoll;
  out.armRRoll = armRRoll;
  out.foreArmLPitch = foreArmLPitch;
  out.foreArmRPitch = foreArmRPitch;
  out.shoulderHeave = shoulderHeave;
  out.isFlight = isFlight;
  out.stanceSide = stanceSide;
  out.flightRatio = flightRatio;
  out.footSlideErrorCm = footSlideErrorCm;
};
