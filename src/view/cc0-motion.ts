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
const axisX = new THREE.Vector3(1, 0, 0);
const axisY = new THREE.Vector3(0, 1, 0);
const axisZ = new THREE.Vector3(0, 0, 1);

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
 * Applies phase-aligned CC0 Quaternius motion-capture locomotion (Idle <-> Jog <-> Sprint)
 * blended seamlessly onto a VRM 0.x/1.0 normalized rig, layered with procedural additive
 * corner lean, slope/spurt torso pitch, bonk fatigue slouch, head stabilization & SpringBone wind!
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
      // Blend Jog <-> Sprint cleanly (both phase-aligned to Left Foot Contact at phase=0.0!)
      const jrSum = nJog + nSprint || 1;
      qBlend.copy(qJog).slerp(qSprint, nSprint / jrSum);
      if (nIdle > 0.001) {
        qBlend.slerp(qIdle, nIdle);
      }
    }

    // Fallback: if VRM lacks optional upperChest bone, fold its rotation cleanly into chest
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
    const dy =
      isIdle
        ? idleDy * 0.45
        : (nJog * jogDy + nSprint * sprintDy) * 0.72;
    hipsNode.position.y = baseHipY + dy / Math.max(0.5, heightScale);
  }

  // Procedural Additive Layers (keeps mocap hips/legs natural while honoring game physics!)
  const spineNode = hum.getNormalizedBoneNode('spine');
  if (spineNode && !isIdle) {
    // Extra forward drive during Last Spurt / Zone, or hunched slump during Bonk
    const extraPitch = isBonk
      ? 0.24
      : isZone
        ? 0.14
        : isSpurt
          ? 0.1
          : 0.0;
    const cornerRoll = pose.bodyRoll * 0.72;
    qAddX.setFromAxisAngle(axisX, s * extraPitch);
    qAddZ.setFromAxisAngle(axisZ, s * cornerRoll);
    spineNode.quaternion.premultiply(qAddZ).premultiply(qAddX);
  }

  // Mild whole-body lean via hips only when actively leaning corners (keeps mocap stride authentic)
  if (hipsNode && !isIdle && Math.abs(pose.bodyRoll) > 0.05) {
    qAddZ.setFromAxisAngle(axisZ, s * pose.bodyRoll * 0.35);
    hipsNode.quaternion.premultiply(qAddZ);
  }

  const headNode = hum.getNormalizedBoneNode('head');
  if (headNode && !isIdle) {
    const headAddPitch = isBonk ? 0.22 : isZone ? -0.1 : isSpurt ? -0.06 : 0;
    const headAddYaw = pose.headYaw * 0.45;
    const headAddRoll = -pose.bodyRoll * 0.45;
    qAddX.setFromAxisAngle(axisX, s * headAddPitch);
    qAddY.setFromAxisAngle(axisY, headAddYaw);
    qAddZ.setFromAxisAngle(axisZ, s * headAddRoll);
    headNode.quaternion.premultiply(qAddZ).premultiply(qAddY).premultiply(qAddX);
  }

  const fingerCurl = isIdle ? 0.2 : isBonk ? 0.15 : 0.74;
  setFingerCurl(vrm, 'left', fingerCurl, isVrm0);
  setFingerCurl(vrm, 'right', fingerCurl, isVrm0);

  applyWindToVrmSpringBones(vrm, backDirX, 0.14, backDirZ, wind);
  applyExpressionToVrm(vrm, expr);
  vrm.update(dt);
};
