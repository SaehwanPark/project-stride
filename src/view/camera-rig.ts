import * as THREE from 'three';
import type { CameraCutAngle, RunnerSnapshot } from '@shared/index';

export type DebugCameraMode = 'auto' | 'rear' | 'side' | 'front' | CameraCutAngle;

export interface CameraRig {
  readonly camera: THREE.PerspectiveCamera;
  readonly currentAngleName: string;
  addFreeLookDelta(dx: number): void;
  setMode(mode: DebugCameraMode): void;
  update(
    focus: RunnerSnapshot,
    dt: number,
    elapsedSec: number,
    broadcastOverride?: CameraCutAngle | null,
    snapImmediate?: boolean,
  ): void;
  resize(width: number, height: number): void;
}

const clamp = (v: number, lo: number, hi: number): number =>
  Math.max(lo, Math.min(hi, v));

export const createCameraRig = (aspect: number): CameraRig => {
  const camera = new THREE.PerspectiveCamera(62, aspect, 0.2, 1600);

  // Pre-allocated scratch vectors to keep per-frame allocations at zero
  const desiredPos = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  const currentPos = new THREE.Vector3(0, 4, 8);
  const currentTarget = new THREE.Vector3(0, 1.4, 0);
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();

  let mode: DebugCameraMode = 'auto';
  let freeLookYaw = 0;
  let freeLookIdleSec = 0;
  let swingOffset = 0;
  let currentAngleName = 'rear';
  let initialized = false;

  return {
    camera,
    get currentAngleName() {
      return currentAngleName;
    },
    addFreeLookDelta(dx: number) {
      freeLookYaw = clamp(freeLookYaw - dx * 0.0045, -1.65, 1.65);
      freeLookIdleSec = 0;
    },
    setMode(nextMode: DebugCameraMode) {
      mode = nextMode;
    },
    resize(width: number, height: number) {
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
    },
    update(focus, dt, elapsedSec, broadcastOverride = null, snapImmediate = false) {
      const safeDt = Math.min(0.1, Math.max(0.001, dt));
      const speed = focus.speed as number;
      const isZone = focus.locomotion.tag === 'zone';
      const isSpurt = focus.locomotion.tag === 'last_spurt';
      const isSlingshot = focus.aero.tag === 'slingshot_burst';

      // Auto-center Free Look after 0.65s of no mouse input
      freeLookIdleSec += safeDt;
      if (freeLookIdleSec > 0.65) {
        freeLookYaw += (0 - freeLookYaw) * Math.min(1, safeDt * 4.8);
        if (Math.abs(freeLookYaw) < 0.002) freeLookYaw = 0;
      }

      forward.set(focus.forward.x, focus.forward.y, focus.forward.z).normalize();
      right.set(focus.right.x, focus.right.y, focus.right.z).normalize();

      const activeAngle: DebugCameraMode = broadcastOverride ?? (mode === 'auto' ? 'rear' : mode);
      currentAngleName = activeAngle;

      // Dynamic FOV expands with speed + subtle surge on Zone / Slingshot / Spurt
      let targetFov = 60 + Math.min(20, speed * 0.72);
      if (isZone) targetFov += 7.5;
      else if (isSlingshot) targetFov += 5.5;
      else if (isSpurt) targetFov += 4.0;

      // Corner outward dynamic swing ("back problem" solution)
      const targetSwing = (focus.leanAngle as number) * 5.2;
      swingOffset += (targetSwing - swingOffset) * Math.min(1, safeDt * 5.0);

      desiredTarget.set(
        focus.worldPos.x + forward.x * 1.6,
        focus.worldPos.y + 1.32,
        focus.worldPos.z + forward.z * 1.6,
      );

      switch (activeAngle) {
        case 'side': {
          desiredPos.set(
            focus.worldPos.x + right.x * 5.4,
            focus.worldPos.y + 1.45,
            focus.worldPos.z + right.z * 5.4,
          );
          targetFov = 48;
          break;
        }
        case 'front': {
          desiredPos.set(
            focus.worldPos.x + forward.x * 5.6 + right.x * 0.9,
            focus.worldPos.y + 1.85,
            focus.worldPos.z + forward.z * 5.6 + right.z * 0.9,
          );
          targetFov = 54;
          break;
        }
        case 'side_track': {
          desiredPos.set(
            focus.worldPos.x + right.x * 9.5 + forward.x * 4.5,
            focus.worldPos.y + 2.2,
            focus.worldPos.z + right.z * 9.5 + forward.z * 4.5,
          );
          targetFov = 42;
          break;
        }
        case 'low_hero': {
          desiredPos.set(
            focus.worldPos.x + forward.x * 4.2 - right.x * 3.1,
            focus.worldPos.y + 0.72,
            focus.worldPos.z + forward.z * 4.2 - right.z * 3.1,
          );
          desiredTarget.y += 0.15;
          targetFov = 52;
          break;
        }
        case 'helicopter': {
          const orbit = Math.sin(elapsedSec * 0.45) * 6;
          desiredPos.set(
            focus.worldPos.x - forward.x * 11 + right.x * (12 + orbit),
            focus.worldPos.y + 15.5,
            focus.worldPos.z - forward.z * 11 + right.z * (12 + orbit),
          );
          targetFov = 50;
          break;
        }
        case 'finish_photo': {
          desiredPos.set(
            focus.worldPos.x + right.x * 11.5,
            focus.worldPos.y + 1.85,
            focus.worldPos.z + right.z * 11.5,
          );
          targetFov = 36;
          break;
        }
        case 'chase':
        case 'rear':
        default: {
          // Orbit chase offset using freeLookYaw + outward corner swing
          const dist = 5.9 + Math.min(1.6, speed * 0.055);
          const height = 2.55 - (isZone ? 0.25 : 0);
          const cosY = Math.cos(freeLookYaw);
          const sinY = Math.sin(freeLookYaw);
          const backX = -forward.x * cosY + right.x * sinY;
          const backZ = -forward.z * cosY + right.z * sinY;
          const lateral = -swingOffset;

          desiredPos.set(
            focus.worldPos.x + backX * dist + right.x * lateral,
            focus.worldPos.y + height,
            focus.worldPos.z + backZ * dist + right.z * lateral,
          );
          break;
        }
      }

      if (!initialized || snapImmediate) {
        currentPos.copy(desiredPos);
        currentTarget.copy(desiredTarget);
        camera.fov = targetFov;
        initialized = true;
      } else {
        const followRate = activeAngle === 'rear' || activeAngle === 'chase' ? 9.0 : 6.2;
        const alpha = Math.min(1, safeDt * followRate);
        currentPos.lerp(desiredPos, alpha);
        currentTarget.lerp(desiredTarget, alpha);
        camera.fov += (targetFov - camera.fov) * Math.min(1, safeDt * 6.0);
      }

      // Subtle high-speed micro camera shake during spurt/zone
      if ((isZone || isSlingshot) && !snapImmediate) {
        const shake = isZone ? 0.055 : 0.035;
        currentPos.x += Math.sin(elapsedSec * 57) * shake;
        currentPos.y += Math.cos(elapsedSec * 49) * shake;
      }

      camera.position.copy(currentPos);
      camera.lookAt(currentTarget);
      camera.updateProjectionMatrix();
    },
  };
};
