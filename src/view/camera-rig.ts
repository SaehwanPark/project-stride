import { tour, type RaceMetric } from '@sim/course-scale';
import { createStrideShot } from './stride-shot';
import { createDuelShot } from './duel-shot';
import { createFraming } from './chase-shot';
import { assembly, frameStart, fromBlocks, handoffTime } from './start-shot';
import { zoneMotion } from './effort-motion';
import * as THREE from 'three';
import type { CameraCutAngle, RunnerSnapshot } from '@shared/index';

export type DebugCameraMode =
  | 'auto'
  | 'grid'
  | 'reaction'
  | 'result'
  | 'rear'
  | 'side'
  | 'front'
  | 'showcase'
  | 'portrait'
  | 'front_closeup'
  | 'side_profile'
  | 'foot_closeup'
  | 'corner_front45'
  | 'side_45'
  | CameraCutAngle;

export interface CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  readonly currentAngleName: string;
  readonly currentSwingYawDeg: number;
  addFreeLookDelta(dx: number): void;
  setMode(mode: DebugCameraMode): void;
  update(
    focus: RunnerSnapshot,
    dt: number,
    elapsedSec: number,
    broadcastOverride?: CameraCutAngle | null,
    snapImmediate?: boolean,
    overrideSpeedMps?: number | null,
    overrideLocomotion?: RunnerSnapshot['locomotion']['tag'] | null,
    roadWidth?: number,
    rival?: RunnerSnapshot,
    reducedMotion?: boolean,
    field?: readonly RunnerSnapshot[],
    underCanopy?: boolean,
    shotAge?: number,
    comparison?: boolean,
    metric?: RaceMetric,
  ): void;
  resize(width: number, height: number): void;
}

const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const RAD2DEG = 180 / Math.PI;
const DEG2RAD = Math.PI / 180;

export const createCameraRig = (screenWidth: number, screenHeight: number): CameraRig => {
  const camera = new THREE.PerspectiveCamera(52, screenWidth / Math.max(1, screenHeight), 0.15, 2000);

  // Pre-allocated scratch vectors to keep per-frame allocations at zero
  const desiredPos = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  const currentPos = new THREE.Vector3(0, 3.2, 6.5);
  const currentTarget = new THREE.Vector3(0, 1.0, 0);
  const anchor = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();

  let mode: DebugCameraMode = 'auto';
  let freeLookYaw = 0;
  let freeLookIdleSec = 0;
  let swingYawRad = 0;
  let currentAngleName = 'rear';
  const framing = createFraming();
  const duelShot = createDuelShot();
  const strideShot = createStrideShot();
  let initialized = false;
  let opening = false;

  const computeTargetFov = (
    speed: number,
    modeTag: RunnerSnapshot['locomotion']['tag'],
    isSlingshot: boolean,
  ): number => {
    let fov: number;
    if (speed <= 0.5) {
      fov = 52;
    } else if (speed <= 14) {
      fov = lerp(52, 58, clamp(speed / 14, 0, 1));
    } else if (speed <= 21) {
      fov = lerp(58, 65, clamp((speed - 14) / 7, 0, 1));
    } else {
      fov = lerp(65, 69, clamp((speed - 21) / 5, 0, 1));
    }
    if (modeTag === 'zone') fov = 72;
    else if (isSlingshot) fov = Math.max(fov, 69);
    else if (modeTag === 'last_spurt') fov = Math.max(fov, 68);
    return clamp(fov, 52, 76);
  };

  return {
    camera,
    get currentAngleName() {
      return currentAngleName;
    },
    get currentSwingYawDeg() {
      return swingYawRad * RAD2DEG;
    },
    addFreeLookDelta(dx: number) {
      freeLookYaw = clamp(freeLookYaw - dx * 0.0045, -1.65, 1.65);
      freeLookIdleSec = 0;
    },
    setMode(nextMode: DebugCameraMode) {
      mode = nextMode;
      freeLookIdleSec = freeLookYaw = 0;
    },
    resize(width: number, height: number) {
      screenWidth = width;
      screenHeight = height;
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
    },
    update(
      focus,
      dt,
      elapsedSec,
      broadcastOverride = null,
      snapImmediate = false,
      overrideSpeedMps = null,
      overrideLocomotion = null,
      roadWidth = Infinity,
      rival,
      reducedMotion = false,
      field,
      underCanopy = false,
      shotAge,
      comparison,
      metric = tour,
    ) {
      const safeDt = Math.min(0.1, Math.max(0.001, dt));
      const speed = overrideSpeedMps !== null ? overrideSpeedMps : (focus.speed as number);
      const modeTag = overrideLocomotion !== null ? overrideLocomotion : focus.locomotion.tag;
      const isZone = modeTag === 'zone';
      const isSlingshot = focus.aero.tag === 'slingshot_burst';
      const isCorner = modeTag === 'corner_lean';

      // Leave a short inspection window, then settle within one second.
      freeLookIdleSec += safeDt;
      if (freeLookIdleSec > 0.25) {
        freeLookYaw *= Math.exp(-12 * safeDt);
        if (Math.abs(freeLookYaw) < 0.002) freeLookYaw = 0;
      }

      forward.set(focus.forward.x, focus.forward.y, focus.forward.z).normalize();
      right.set(focus.right.x, focus.right.y, focus.right.z).normalize();

      const profile = broadcastOverride === 'side_track' && !rival ? shotAge : undefined;
      const stride = strideShot(profile, focus, field, right, forward, reducedMotion);
      if (profile !== undefined && !stride) broadcastOverride = 'chase';
      const activeAngle: DebugCameraMode = broadcastOverride ?? (mode === 'auto' ? 'rear' : mode);
      currentAngleName = activeAngle;

      const beat = zoneMotion(focus, elapsedSec);
      let targetFov = reducedMotion
        ? computeTargetFov(Math.min(speed, 21), 'cruising', false)
        : computeTargetFov(speed, modeTag, isSlingshot);
      if (beat && !reducedMotion) targetFov = 65 - 2 * beat.compression + 7 * beat.release;

      // Corner outward dynamic swing Yaw 8° ~ 15° (spec §4.3 — solves the "back problem"!)
      const leanNorm = clamp(Math.abs(focus.leanAngle as number) / 0.34, 0, 1);
      const swingSign = (focus.leanAngle as number) >= 0 ? -1 : 1; // swing camera OUTSIDE the corner
      const targetSwingYaw = isCorner
        ? swingSign * lerp(8, 15, Math.max(0.35, leanNorm)) * DEG2RAD
        : swingSign * leanNorm * 10 * DEG2RAD;

      if (snapImmediate) {
        swingYawRad = targetSwingYaw;
      } else {
        swingYawRad += (targetSwingYaw - swingYawRad) * -Math.expm1(-7 * safeDt);
      }

      // Default target slightly above chest so full 5.8-head runner rests at 25%~65% screen height
      desiredTarget.set(
        focus.worldPos.x + forward.x * 0.65,
        focus.worldPos.y + 1.02,
        focus.worldPos.z + forward.z * 0.65,
      );

      if (activeAngle !== 'showcase' && activeAngle !== 'result' && camera.view?.enabled) camera.clearViewOffset();
      if (activeAngle === 'grid') opening = !reducedMotion && elapsedSec > 5.068;
      else if (activeAngle !== 'rear' || elapsedSec >= handoffTime || reducedMotion ||
          Math.abs(freeLookYaw) > 0.0002 || broadcastOverride) opening = false;
      const starting = activeAngle === 'grid' || opening;
      if (starting) {
        const range = lerp(4.24, 3.98, clamp(speed / 21, 0, 1));
        const [angle, distance, eye, height, lead, fov, side = 0] = activeAngle === 'grid'
          ? assembly(elapsedSec, reducedMotion)
          : fromBlocks(elapsedSec, range, targetFov);
        const fit = frameStart(angle, camera.aspect);
        const fade = activeAngle === 'grid' ? Number(reducedMotion)
          : THREE.MathUtils.smoothstep(elapsedSec, 0.368, handoffTime);
        desiredPos.copy(focus.worldPos)
          .addScaledVector(forward, Math.cos(angle) * distance)
          .addScaledVector(right, Math.sin(angle) * distance);
        desiredPos.y += eye + forward.y * Math.cos(angle) * distance * (1 - fade);
        desiredTarget.copy(focus.worldPos).addScaledVector(forward, lead).addScaledVector(right, side);
        desiredTarget.y += height;
        targetFov = 2 * RAD2DEG * Math.atan(Math.tan(fov * DEG2RAD / 2) * lerp(fit, 1, fade));
      } else if (rival && broadcastOverride && broadcastOverride !== 'finish_photo') {
        const pair = duelShot({
          focus, rival, right, forward, field, age: shotAge, aspect: camera.aspect,
          mode: broadcastOverride, reduced: reducedMotion, comparison,
        });
        desiredTarget.copy(focus.worldPos).addScaledVector(right, pair.x).addScaledVector(forward, pair.z);
        desiredTarget.y += pair.y;
        desiredPos.copy(desiredTarget).addScaledVector(right, pair.side).addScaledVector(forward, pair.back);
        desiredPos.y += pair.eye;
        // Leave space to run into without swinging the lens off the track normal.
        if (comparison && pair.back === 0) {
          camera.setViewOffset(screenWidth, screenHeight, -screenWidth * 0.083, 0, screenWidth, screenHeight);
        }
        targetFov = pair.fov;
        snapImmediate = true;
      } else switch (activeAngle) {
        case 'showcase': {
          // Frame the runner inside the unobstructed region beside or above the kit panel.
          const stacked = screenWidth < 680;
          const panel = Math.min(screenWidth * 0.58, clamp(screenWidth * 0.46, 420, 660));
          const offsetX = stacked ? -screenWidth * 0.087 : panel * 0.5;
          const offsetY = stacked ? screenHeight * 0.282 : 0;
          camera.setViewOffset(screenWidth, screenHeight, offsetX, offsetY, screenWidth, screenHeight);
          const angle = speed > 0 ? 0.641 + (reducedMotion ? 0 : 0.118 * Math.sin(elapsedSec * 0.85)) : 0.421;
          const distance = stacked ? 6.97 : Math.max(3.65, 2.21 * screenHeight / (screenWidth - panel));
          desiredPos.copy(focus.worldPos)
            .addScaledVector(forward, Math.cos(angle) * distance)
            .addScaledVector(right, Math.sin(angle) * distance);
          desiredPos.y += 0.819;
          desiredTarget.copy(focus.worldPos).addScaledVector(forward, speed > 0 ? 0.234 : 0.081);
          desiredTarget.y += speed > 0 ? 0.824 : 0.882;
          targetFov = stacked ? 43.3 : 35.2;
          break;
        }
        case 'portrait': {
          desiredPos.copy(focus.worldPos).addScaledVector(forward, 2.35).addScaledVector(right, 0.48);
          const sag = modeTag === 'bonk' ? 1 : focus.recovery;
          desiredPos.y += 1.32 - sag * 0.28;
          desiredTarget.copy(focus.worldPos).addScaledVector(forward, 0.25);
          desiredTarget.y += 1.46 - sag * 0.14;
          targetFov = 21;
          break;
        }
        case 'front_closeup': {
          // Shot 1 (docs/04 §5.1): Front 3/4 closeup showing full 5.8-head figure, face, catchlights & MToon shading
          desiredPos.set(
            focus.worldPos.x + forward.x * 2.55 + right.x * 0.95,
            focus.worldPos.y + 1.24,
            focus.worldPos.z + forward.z * 2.55 + right.z * 0.95,
          );
          desiredTarget.set(focus.worldPos.x, focus.worldPos.y + 1.0, focus.worldPos.z);
          targetFov = 48;
          break;
        }
        case 'side_profile':
        case 'side': {
          // Shot 2 (docs/04 §5.1): True 90° lateral profile framing full flight scissor + horizontal hair
          desiredPos.set(
            focus.worldPos.x + right.x * 3.65,
            focus.worldPos.y + 1.08,
            focus.worldPos.z + right.z * 3.65,
          );
          desiredTarget.set(
            focus.worldPos.x + forward.x * 0.08,
            focus.worldPos.y + 0.92,
            focus.worldPos.z + forward.z * 0.08,
          );
          targetFov = 48;
          break;
        }
        case 'foot_closeup': {
          // Shot 3 (docs/04 §5.1): Low ankle-height 3/4 closeup on forefoot contact, shadow & VFX
          desiredPos.set(
            focus.worldPos.x + right.x * 2.15 + forward.x * 0.65,
            focus.worldPos.y + 0.42,
            focus.worldPos.z + right.z * 2.15 + forward.z * 0.65,
          );
          desiredTarget.set(
            focus.worldPos.x + forward.x * 0.08,
            focus.worldPos.y + 0.36,
            focus.worldPos.z + forward.z * 0.08,
          );
          targetFov = 46;
          break;
        }
        case 'corner_front45': {
          // Shot 4a (docs/04 §5.1): Front 45° angle revealing bank roll, head level stabilization & skirt clearance
          desiredPos.set(
            focus.worldPos.x + forward.x * 2.15 + right.x * 1.95,
            focus.worldPos.y + 1.15,
            focus.worldPos.z + forward.z * 2.15 + right.z * 1.95,
          );
          desiredTarget.set(focus.worldPos.x, focus.worldPos.y + 0.88, focus.worldPos.z);
          targetFov = 48;
          break;
        }
        case 'side_45': {
          // Shot 6 (docs/04 §5.1): Side 45° revealing bonk droop, hunched shoulders & expression
          desiredPos.set(
            focus.worldPos.x + forward.x * 1.85 + right.x * 2.15,
            focus.worldPos.y + 1.28,
            focus.worldPos.z + forward.z * 1.85 + right.z * 2.15,
          );
          desiredTarget.set(focus.worldPos.x, focus.worldPos.y + 0.92, focus.worldPos.z);
          targetFov = 46;
          break;
        }
        case 'front': {
          desiredPos.set(
            focus.worldPos.x + forward.x * 2.9 + right.x * 0.7,
            focus.worldPos.y + 1.28,
            focus.worldPos.z + forward.z * 2.9 + right.z * 0.7,
          );
          desiredTarget.set(focus.worldPos.x, focus.worldPos.y + 1.0, focus.worldPos.z);
          targetFov = 46;
          break;
        }
        case 'draft_track':
        case 'side_track': {
          if (stride) {
            desiredTarget.copy(focus.worldPos).addScaledVector(forward, 0.251);
            desiredTarget.y += 0.801;
            desiredPos.copy(desiredTarget)
              .addScaledVector(right, stride.side)
              .addScaledVector(forward, stride.advance);
            desiredPos.y -= 0.154;
            targetFov = 37.84;
            snapImmediate = true;
            break;
          }
          desiredPos.set(
            focus.worldPos.x + right.x * 7.8 + forward.x * 3.8,
            focus.worldPos.y + 1.85,
            focus.worldPos.z + right.z * 7.8 + forward.z * 3.8,
          );
          targetFov = 40;
          break;
        }
        case 'low_hero': {
          desiredPos.set(
            focus.worldPos.x + forward.x * 3.6 - right.x * 2.1,
            focus.worldPos.y + 0.72,
            focus.worldPos.z + forward.z * 3.6 - right.z * 2.1,
          );
          desiredTarget.set(focus.worldPos.x, focus.worldPos.y + 1.0, focus.worldPos.z);
          targetFov = 48;
          break;
        }
        case 'helicopter': {
          if (underCanopy) {
            desiredPos.set(
              focus.worldPos.x - forward.x * 6.8 + right.x * 2.2,
              focus.worldPos.y + 3.1,
              focus.worldPos.z - forward.z * 6.8 + right.z * 2.2,
            );
            targetFov = 58;
          } else {
            const orbit = reducedMotion ? 0 : Math.sin(elapsedSec * 0.45) * 3;
            desiredPos.set(
              focus.worldPos.x - forward.x * 8.5 + right.x * (5 + orbit),
              focus.worldPos.y + 10.5,
              focus.worldPos.z - forward.z * 8.5 + right.z * (5 + orbit),
            );
            targetFov = 50;
          }
          break;
        }
        case 'finish_drive': {
          // Stay inside the raised hands as the runner closes on the tracking camera.
          const push = reducedMotion ? 0.5 : THREE.MathUtils.smoothstep(shotAge ?? 0, 0.08, 1.53);
          desiredTarget.copy(focus.worldPos).addScaledVector(forward, 0.28);
          desiredTarget.y += 1.246 + 0.055 * push;
          desiredPos.copy(desiredTarget)
            .addScaledVector(forward, 2.98 - 0.41 * push)
            .addScaledVector(right, 0.22);
          desiredPos.y -= 0.094;
          targetFov = 23.6;
          snapImmediate = true;
          break;
        }
        case 'finish_photo': {
          const close = rival && Math.hypot(rival.worldPos.x-focus.worldPos.x, rival.worldPos.z-focus.worldPos.z) < 3;
          const side = close ? (rival.d < focus.d ? 1 : -1) : focus.d > 0 ? -1 : 1;
          // The elevated side view keeps both lanes visible even on a same-tick finish.
          desiredTarget.copy(focus.worldPos).addScaledVector(forward, 0.19);
          desiredTarget.y += 0.93;
          if (close) desiredTarget.addScaledVector(right, (rival.d-focus.d) / 2);
          desiredPos.copy(desiredTarget).addScaledVector(right, side * (close ? 2.41 : 3.25))
            .addScaledVector(forward, close ? -1.28 : 1.3);
          desiredPos.y += close ? 3.63 : 1.24;
          targetFov = close ? 33 : 42;
          break;
        }
        case 'result': {
          const smile = focus.rank === 1;
          const settle = shotAge ?? 1;
          const front = smile ? 0.618 : 0.399;
          const shift = screenWidth < 840 ? 0 : screenWidth * 0.269;
          camera.setViewOffset(screenWidth, screenHeight, shift, 0, screenWidth, screenHeight);
          desiredTarget.copy(focus.worldPos).addScaledVector(forward, 0.1);
          desiredTarget.y += smile ? 0.972 : 0.867;
          desiredPos.copy(desiredTarget)
            .addScaledVector(right, Math.sin(front) * 3.42)
            .addScaledVector(forward, Math.cos(front) * 3.42);
          desiredPos.y += smile ? -0.213 : 0.762;
          targetFov = lerp(33.6, smile ? 36.4 : 34.13, settle);
          break;
        }
        case 'reaction': {
          desiredPos.copy(focus.worldPos).addScaledVector(forward, 2.44).addScaledVector(right, 0.89);
          desiredPos.y += 1.49;
          desiredTarget.copy(focus.worldPos);
          desiredTarget.y += 1.27;
          targetFov = camera.aspect < 1 ? 47 : 35;
          break;
        }
        case 'rear': {
          const point = framing({
            metric,
            focus,
            field: field ?? [],
            speed,
            delta: safeDt,
            time: elapsedSec,
            width: roadWidth,
            aspect: camera.aspect,
            turn: swingYawRad,
            yaw: freeLookYaw,
            reduced: reducedMotion,
            reset: snapImmediate || !initialized,
            charge: beat ? 1 - beat.release : 0,
            fov: targetFov,
          });
          desiredPos.copy(focus.worldPos)
            .addScaledVector(forward, -point.back)
            .addScaledVector(right, point.side);
          desiredPos.y += point.eye;
          desiredTarget.copy(focus.worldPos)
            .addScaledVector(forward, point.lead)
            .addScaledVector(right, point.lateral);
          desiredTarget.y += point.at;
          targetFov = point.fov;
          break;
        }
        case 'chase':
        default: {
          const approach = isZone && !reducedMotion ? 1 - (beat?.release ?? 1) : 0;
          const dist = isZone && !reducedMotion
            ? 3.4 - 0.72 * approach
            : lerp(4.24, 3.98, clamp(speed / 21, 0, 1));
          const height =
            broadcastOverride === 'chase' ? 3.35 : (isZone && !reducedMotion ? 1.55 - 0.16 * approach : 1.78) + leanNorm * 0.24;
          // Keep the orbit inside the rails even when looking out from the shoulder.
          const edge = Math.max(0, roadWidth / 2 - 0.95);
          const totalYaw = clamp(
            freeLookYaw + swingYawRad,
            Math.asin(clamp((-edge - focus.d) / dist, -1, 1)),
            Math.asin(clamp((edge - focus.d) / dist, -1, 1)),
          );
          const lookAhead = broadcastOverride === 'chase' ? 1.62 : 2.1 * Math.max(0, Math.cos(freeLookYaw));
          const cosY = Math.cos(totalYaw);
          const sinY = Math.sin(totalYaw);
          const backX = -forward.x * cosY + right.x * sinY;
          const backZ = -forward.z * cosY + right.z * sinY;

          desiredPos.set(
            focus.worldPos.x + backX * dist,
            focus.worldPos.y + height - forward.y * dist,
            focus.worldPos.z + backZ * dist,
          );
          desiredTarget.set(
            focus.worldPos.x + forward.x * lookAhead,
            focus.worldPos.y + 1.13 + forward.y * lookAhead,
            focus.worldPos.z + forward.z * lookAhead,
          );
          // In a drafting pack, look across the queue to keep the runner ahead visible.
          if (field && broadcastOverride === 'chase') {
            let nearest = 2.8;
            for (const other of field) {
              if (other === focus || other.finishTick !== null) continue;
              const dx = other.worldPos.x - focus.worldPos.x;
              const dz = other.worldPos.z - focus.worldPos.z;
              if (dx * forward.x + dz * forward.z < -0.5) continue;
              nearest = Math.min(nearest, Math.hypot(dx, dz));
            }
            const pack = reducedMotion ? 0.5 : 1 - THREE.MathUtils.smoothstep(nearest, 0.7, 2.8);
            const side = clamp(roadWidth / 2 - 0.95 - focus.d, 0, 2.55);
            desiredPos.addScaledVector(right, side * pack).addScaledVector(forward, 2.5 * pack);
            desiredPos.y += pack * 0.55;
            desiredTarget.addScaledVector(forward, -1.24 * pack);
            targetFov = lerp(targetFov, 44, pack);
          }
          break;
        }
      }

      // Keep smoothing in runner-relative space so speed cannot add follow distance.
      anchor.copy(focus.worldPos);
      desiredPos.sub(anchor);
      desiredTarget.sub(anchor);
      if (!initialized || snapImmediate || starting) {
        currentPos.copy(desiredPos);
        currentTarget.copy(desiredTarget);
        camera.fov = targetFov;
        initialized = true;
      } else {
        const followRate = activeAngle === 'side_track' && rival ? 18
          : activeAngle === 'rear' || activeAngle === 'chase' ? 9.5 : 6.4;
        const alpha = -Math.expm1(-safeDt * followRate);
        currentPos.lerp(desiredPos, alpha);
        currentTarget.lerp(desiredTarget, alpha);
        camera.fov += (targetFov - camera.fov) * -Math.expm1(-safeDt * 5.6);
      }

      camera.position.copy(currentPos).add(anchor);
      if ((isZone || isSlingshot) && !snapImmediate && !reducedMotion) {
        const shake = isZone ? 0.027 * (beat?.drive ?? 0) : 0.014;
        camera.position.x += Math.sin(elapsedSec * 57) * shake;
        camera.position.y += Math.cos(elapsedSec * 49) * shake;
      }

      camera.lookAt(desiredTarget.copy(currentTarget).add(anchor));
      camera.updateProjectionMatrix();
    },
  };
};
