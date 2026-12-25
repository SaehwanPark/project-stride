import * as THREE from 'three';
import type { VRM, VRMHumanBoneName } from '@pixiv/three-vrm';
import type { ComputedGaitPose } from './gait-solver';
import type { ExpressionState, SpringWindResult } from './spring-expression';
import { applyExpressionToVrm, applyWindToVrmSpringBones } from './spring-expression';

export interface Cc0ClipData {
  readonly duration: number;
  readonly phaseShift: number;
  readonly hipsDeltaY: readonly number[];
  readonly bones: Readonly<Record<string, readonly number[]>>;
}

export interface Cc0MotionBundle {
  readonly source: string;
  readonly samples: number;
  readonly clips: {
    readonly idle: Cc0ClipData;
    readonly jog: Cc0ClipData;
    readonly sprint: Cc0ClipData;
  };
}

let cachedBundle: Cc0MotionBundle | null = null;
let loadPromise: Promise<Cc0MotionBundle | null> | null = null;

/** Lazily fetches & caches the 59KB CC0 Quaternius locomotion motion bundle once per session. */
export const ensureCc0MotionBundle = (): Promise<Cc0MotionBundle | null> => {
  if (cachedBundle) return Promise.resolve(cachedBundle);
  if (!loadPromise) {
    loadPromise = fetch('/assets/motions/cc0-locomotion.json')
      .then((res) => {
        if (!res.ok) return null;
        return res.json() as Promise<Cc0MotionBundle>;
      })
      .then((data) => {
        if (data?.clips?.idle && data.clips.jog && data.clips.sprint) {
          cachedBundle = data;
          return data;
        }
        return null;
      })
      .catch(() => null);
  }
  return loadPromise;
};

export const getCachedCc0MotionBundle = (): Cc0MotionBundle | null => cachedBundle;

// Pre-allocated scratch math objects (zero hot-loop allocations!)
const q0 = new THREE.Quaternion();
const q1 = new THREE.Quaternion();
const qIdle = new THREE.Quaternion();
const qJog = new THREE.Quaternion();
const qSprint = new THREE.Quaternion();
const qBlend = new THREE.Quaternion();
const qAddX = new THREE.Quaternion();
const qAddY = new THREE.Quaternion();
const qAddZ = new THREE.Quaternion();
const qIdentity = new THREE.Quaternion();
const qArmSwingX = new THREE.Quaternion();
const qArmDropZ = new THREE.Quaternion();
const qArmInY = new THREE.Quaternion();
const axisX = new THREE.Vector3(1, 0, 0);
const axisY = new THREE.Vector3(0, 1, 0);
const axisZ = new THREE.Vector3(0, 0, 1);

const clampNum = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

const sampleClipQuat = (
  clip: Cc0ClipData,
  boneName: string,
  phase01: number,
  sampleCount: number,
  isVrm0: boolean,
  out: THREE.Quaternion,
): boolean => {
  const arr = clip.bones[boneName];
  if (!arr || arr.length < sampleCount * 4) return false;
  const wrapped = ((phase01 % 1) + 1) % 1;
  const f = wrapped * sampleCount;
  const i0 = Math.floor(f) % sampleCount;
  const i1 = (i0 + 1) % sampleCount;
  const u = f - Math.floor(f);

  const b0 = i0 * 4;
  const b1 = i1 * 4;
  // Flip X & Z when converting VRM 1.0 (+Z front) normalized space to VRM 0.x (-Z front)
  const sx = isVrm0 ? -1 : 1;
  q0.set(sx * arr[b0]!, arr[b0 + 1]!, sx * arr[b0 + 2]!, arr[b0 + 3]!);
  q1.set(sx * arr[b1]!, arr[b1 + 1]!, sx * arr[b1 + 2]!, arr[b1 + 3]!);
  out.copy(q0).slerp(q1, u);
  return true;
};

const sampleClipHipY = (clip: Cc0ClipData, phase01: number, sampleCount: number): number => {
  const arr = clip.hipsDeltaY;
  if (arr.length < sampleCount) return 0;
  const wrapped = ((phase01 % 1) + 1) % 1;
  const f = wrapped * sampleCount;
  const i0 = Math.floor(f) % sampleCount;
  const i1 = (i0 + 1) % sampleCount;
  const u = f - Math.floor(f);
  return arr[i0]! + (arr[i1]! - arr[i0]!) * u;
};

// Legs & core driven by CC0 mocap; upper arms/elbows overridden with athletic track-sprinter form when running
const DRIVEN_BONES: readonly VRMHumanBoneName[] = [
  'hips',
  'spine',
  'chest',
  'upperChest',
  'neck',
  'head',
  'leftShoulder',
  'leftUpperArm',
  'leftLowerArm',
  'leftHand',
  'rightShoulder',
  'rightUpperArm',
  'rightLowerArm',
  'rightHand',
  'leftUpperLeg',
  'leftLowerLeg',
  'leftFoot',
  'leftToes',
  'rightUpperLeg',
  'rightLowerLeg',
  'rightFoot',
  'rightToes',
];

const setFingerCurl = (
  vrm: VRM,
  side: 'left' | 'right',
  curlRad: number,
  isVrm0: boolean,
): void => {
  const sgn = (side === 'left' ? -1 : 1) * (isVrm0 ? -1 : 1);
  const bones: readonly VRMHumanBoneName[] = [
    `${side}IndexProximal`,
    `${side}IndexIntermediate`,
    `${side}MiddleProximal`,
    `${side}MiddleIntermediate`,
    `${side}RingProximal`,
    `${side}RingIntermediate`,
    `${side}LittleProximal`,
    `${side}LittleIntermediate`,
  ];
  for (const b of bones) {
    const node = vrm.humanoid.getNormalizedBoneNode(b);
    if (node) node.quaternion.setFromAxisAngle(axisZ, sgn * curlRad);
  }
  const thumb = vrm.humanoid.getNormalizedBoneNode(`${side}ThumbProximal`);
  if (thumb) {
    thumb.quaternion.setFromAxisAngle(axisY, sgn * -curlRad * 0.45);
  }
};

/**
 * Applies phase-aligned CC0 Quaternius motion-capture legs/hips (Idle <-> Jog <-> Sprint),
 * tames the raw clip's exaggerated 50° lean / ±31° twist down to authentic track-sprinter posture
 * (14°~25° lean, ±12° twist), and drives cheek-to-hip sagittal arm swings synced to stride phase!
 */
export const applyCc0LocomotionToVrm = (
  bundle: Cc0MotionBundle,
  vrm: VRM,
  baseHipY: number,
  heightScale: number,
  pose: ComputedGaitPose,
  expr: ExpressionState,
  wind: SpringWindResult,
  dt: number,
  speedMps: number,
  elapsedSec: number,
  backDirX: number,
  backDirZ: number,
): void => {
  const hum = vrm.humanoid;
  const isVrm0 = vrm.meta?.metaVersion === '0';
  const s = isVrm0 ? -1 : 1;
  const samples = bundle.samples;

  const isIdle = speedMps < 0.45;
  const isBonk = expr.name === 'bonk';
  const isZone = expr.name === 'zone';
  const isSpurt = expr.name === 'last_spurt' || isZone;
  const speedNorm = clampNum(speedMps / 22, 0, 1);

  const wIdle = isIdle ? 1 : 0;
  const wJog = isIdle ? 0 : isBonk ? 0.85 : pose.clips.jog + pose.clips.run_drive * 0.52;
  const wSprint = isIdle ? 0 : isBonk ? 0.15 : pose.clips.full_sprint + pose.clips.run_drive * 0.48;
  const sum = wIdle + wJog + wSprint || 1;
  const nIdle = wIdle / sum;
  const nJog = wJog / sum;
  const nSprint = wSprint / sum;

  const idlePhase = ((elapsedSec / Math.max(0.5, bundle.clips.idle.duration)) % 1 + 1) % 1;
  const runPhase = pose.phase01;

  for (const boneName of DRIVEN_BONES) {
    const hasI = sampleClipQuat(bundle.clips.idle, boneName, idlePhase, samples, isVrm0, qIdle);
    const hasJ = sampleClipQuat(bundle.clips.jog, boneName, runPhase, samples, isVrm0, qJog);
    const hasS = sampleClipQuat(bundle.clips.sprint, boneName, runPhase, samples, isVrm0, qSprint);
    if (!hasI && !hasJ && !hasS) continue;

    if (nIdle >= 0.999) {
      qBlend.copy(qIdle);
    } else {
      const jrSum = nJog + nSprint || 1;
      qBlend.copy(qJog).slerp(qSprint, nSprint / jrSum);
      if (nIdle > 0.001) qBlend.slerp(qIdle, nIdle);
    }

    // Dampen raw Quaternius chest/upperChest 35° forward collapse & ±31° twist down to ~35%
    // so torso holds proud track-and-field sprint posture (~16°~25° total lean, ±11° twist)!
    if (!isIdle && (boneName === 'chest' || boneName === 'upperChest')) {
      qBlend.slerp(qIdentity, 0.64);
    }

    if (boneName === 'upperChest') {
      const uc = hum.getNormalizedBoneNode('upperChest');
      if (uc) {
        uc.quaternion.copy(qBlend);
      } else {
        const ch = hum.getNormalizedBoneNode('chest');
        if (ch) ch.quaternion.multiply(qBlend);
      }
      continue;
    }

    const node = hum.getNormalizedBoneNode(boneName);
    if (!node) continue;
    node.quaternion.copy(qBlend);
  }

  // Hips height offset scaled cleanly into vrm.scene local coordinates
  const hipsNode = hum.getNormalizedBoneNode('hips');
  if (hipsNode) {
    const idleDy = sampleClipHipY(bundle.clips.idle, idlePhase, samples);
    const jogDy = sampleClipHipY(bundle.clips.jog, runPhase, samples);
    const sprintDy = sampleClipHipY(bundle.clips.sprint, runPhase, samples);
    const dy = isIdle ? idleDy * 0.45 : (nJog * jogDy + nSprint * sprintDy) * 0.72;
    hipsNode.position.y = baseHipY + dy / Math.max(0.5, heightScale);

    if (!isIdle) {
      // Remove excess ~12° pitch baked into Quaternius Sprint_Loop hips so spine drives athletic angle
      const pitchUndo = -nSprint * 0.21;
      qAddX.setFromAxisAngle(axisX, s * pitchUndo);
      hipsNode.quaternion.premultiply(qAddX);
      if (Math.abs(pose.bodyRoll) > 0.04) {
        qAddZ.setFromAxisAngle(axisZ, s * pose.bodyRoll * 0.35);
        hipsNode.quaternion.premultiply(qAddZ);
      }
    }
  }

  // Spine additive layer: crisp athletic forward drive (spurt/zone) or exhausted bonk slump
  const spineNode = hum.getNormalizedBoneNode('spine');
  if (spineNode && !isIdle) {
    const extraPitch = isBonk ? 0.22 : isZone ? 0.14 : isSpurt ? 0.09 : 0.03;
    const cornerRoll = pose.bodyRoll * 0.65;
    qAddX.setFromAxisAngle(axisX, s * extraPitch);
    qAddZ.setFromAxisAngle(axisZ, s * cornerRoll);
    spineNode.quaternion.premultiply(qAddZ).premultiply(qAddX);
  }

  // Athletic Track-and-Field Sprinter Arm Swing (cheek-to-hip sagittal plane!)
  // Left thigh reaches peak forward around phase 0.56 -> Right arm drives forward!
  if (!isIdle) {
    const armBlend = clampNum((speedMps - 0.5) / 3.0, 0, 1);
    const rightDrive = Math.cos((runPhase - 0.56) * Math.PI * 2);
    const leftDrive = -rightDrive;

    // Asymmetric diagonal L-drive backswing: sweeps rear-outward (~43° azimuth) near shoulder height
    // with a crisp ~70° L-bend on back-drive while keeping forward punch tight (~88°) at chest line
    const fwdAmp = isBonk ? 0.36 : 0.7 + speedNorm * 0.18;
    const backAmp = isBonk
      ? 0.42
      : 1.08 + speedNorm * 0.32 + (isZone ? 0.12 : isSpurt ? 0.06 : 0);
    const elbowBase = isBonk ? 0.94 : 1.38; // ~79° mid: tightens to ~88° fwd, holds crisp ~70° L back
    const elbowDyn = isBonk ? 0.08 : 0.16;

    const applySprinterArm = (
      upperName: VRMHumanBoneName,
      lowerName: VRMHumanBoneName,
      handName: VRMHumanBoneName,
      shoulderName: VRMHumanBoneName,
      sideSign: -1 | 1, // +1 left (+X in VRM1), -1 right (-X in VRM1)
      drive: number,
    ): void => {
      const shoulder = hum.getNormalizedBoneNode(shoulderName);
      if (shoulder) {
        qAddZ.setFromAxisAngle(axisZ, s * -sideSign * (isBonk ? 0.06 : 0.03));
        shoulder.quaternion.copy(qAddZ);
      }

      const upper = hum.getNormalizedBoneNode(upperName);
      if (upper) {
        // Lift and angle back-drive diagonally rear-outward (~43°) near shoulder level clear of hair/skirt
        const tuckOffset = isBonk ? 0.08 : pose.bodyRoll * sideSign * -0.18;
        const backDropBonus = isBonk ? 0 : Math.max(0, -drive) * 0.21;
        const dropZ = s * -sideSign * (1.28 - backDropBonus - Math.max(0, tuckOffset));
        // Negative X lifts lowered arm FORWARD (+Z in VRM1); positive swings back (-Z)
        const swingX = s * -(drive > 0 ? drive * fwdAmp : drive * backAmp);
        // Right-handed +Y rotates +Z toward +X (left/outward) and -Z toward -X (right/inward).
        // Therefore both forward-inward (drive > 0) and back-outward (drive < 0) take negative sign for left (+1):
        // drive > 0 -> -0.08 * drive (inward toward chest/cheek), drive < 0 -> +0.24 * drive (diagonal rear-outward).
        const inwardY = sideSign * (drive > 0 ? -0.08 * drive : 0.24 * drive);

        qArmDropZ.setFromAxisAngle(axisZ, dropZ);
        qArmSwingX.setFromAxisAngle(axisX, swingX);
        qArmInY.setFromAxisAngle(axisY, inwardY);
        qBlend.copy(qArmInY).multiply(qArmSwingX).multiply(qArmDropZ);
        upper.quaternion.slerp(qBlend, armBlend);
      }

      const lower = hum.getNormalizedBoneNode(lowerName);
      if (lower) {
        // Opens dynamically on back-drive (~55°), sharpens on forward punch (~92°)
        const bend = clampNum(elbowBase + drive * elbowDyn, 0.85, 1.72);
        // VRM0 & VRM1 share Y bend sign: left forearm folds forward with -Y, right with +Y
        qBlend.setFromAxisAngle(axisY, -sideSign * bend);
        lower.quaternion.slerp(qBlend, armBlend);
      }

      const hand = hum.getNormalizedBoneNode(handName);
      if (hand) {
        qBlend.setFromAxisAngle(axisX, s * 0.06);
        hand.quaternion.slerp(qBlend, armBlend);
      }
    };

    applySprinterArm('leftUpperArm', 'leftLowerArm', 'leftHand', 'leftShoulder', 1, leftDrive);
    applySprinterArm('rightUpperArm', 'rightLowerArm', 'rightHand', 'rightShoulder', -1, rightDrive);
  }

  // Head stabilization: keep eyes locked ahead down the track (not tilted skyward!)
  const headNode = hum.getNormalizedBoneNode('head');
  if (headNode && !isIdle) {
    const headAddPitch = isBonk ? 0.24 : isZone ? -0.08 : isSpurt ? -0.06 : -0.04;
    const headAddYaw = pose.headYaw * 0.45;
    const headAddRoll = -pose.bodyRoll * 0.5;
    qAddX.setFromAxisAngle(axisX, s * headAddPitch);
    qAddY.setFromAxisAngle(axisY, headAddYaw);
    qAddZ.setFromAxisAngle(axisZ, s * headAddRoll);
    headNode.quaternion.premultiply(qAddZ).premultiply(qAddY).premultiply(qAddX);
  }

  const fingerCurl = isIdle ? 0.2 : isBonk ? 0.16 : 0.85;
  setFingerCurl(vrm, 'left', fingerCurl, isVrm0);
  setFingerCurl(vrm, 'right', fingerCurl, isVrm0);

  applyWindToVrmSpringBones(vrm, backDirX, 0.14, backDirZ, wind);
  applyExpressionToVrm(vrm, expr);
  vrm.update(dt);
};
