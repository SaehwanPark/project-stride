import * as THREE from 'three';
import type { CameraCutAngle, RunnerSnapshot } from '@shared/index';

export type DebugCameraMode = 'auto' | 'rear' | 'side' | 'front' | 'showcase' | CameraCutAngle;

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
  const camera = new THREE.PerspectiveCamera(60, aspect, 0.2, 2000);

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
      let targetFov = 58 + Math.min(20, speed * 0.72);
      if (isZone) targetFov += 7.5;
      else if (isSlingshot) targetFov += 5.5;
      else if (isSpurt) targetFov += 4.0;

      // Corner outward dynamic swing ("back problem" solution)
      const targetSwing = (focus.leanAngle as number) * 5.2;
      swingOffset += (targetSwing - swingOffset) * Math.min(1, safeDt * 5.0);

      desiredTarget.set(
        focus.worldPos.x + forward.x * 1.4,
        focus.worldPos.y + 1.25,
        focus.worldPos.z + forward.z * 1.4,
      );

      switch (activeAngle) {
        case 'showcase': {
          // Crisp Uma Musume garage hero camera positioned cleanly inside the clear pocket (s=4.5..8.35, avoiding rival row!)
          // Wide 64deg FOV frames her full ears-to-cleats silhouette on the left third with coastal sky headroom.
          const drift = Math.sin(elapsedSec * 0.35) * 0.12;
          desiredPos.set(
            focus.worldPos.x + forward.x * 3.75 + right.x * (1.28 + drift),
            focus.worldPos.y + 1.06,
            focus.worldPos.z + forward.z * 3.75 + right.z * (1.28 + drift),
          );
          desiredTarget.set(
            focus.worldPos.x + right.x * 1.06,
            focus.worldPos.y + 0.98,
            focus.worldPos.z + right.z * 1.06,
          );
          targetFov = 64;
          break;
        }
        case 'side': {
          desiredPos.set(
            focus.worldPos.x + right.x * 4.8,
            focus.worldPos.y + 1.38,
            focus.worldPos.z + right.z * 4.8,
          );
          targetFov = 46;
          break;
        }
        case 'front': {
          desiredPos.set(
            focus.worldPos.x + forward.x * 3.4 + right.x * 0.65,
            focus.worldPos.y + 1.58,
            focus.worldPos.z + forward.z * 3.4 + right.z * 0.65,
          );
          desiredTarget.set(
            focus.worldPos.x,
            focus.worldPos.y + 1.28,
            focus.worldPos.z,
          );
          targetFov = 46;
          break;
        }
        case 'side_track': {
          desiredPos.set(
            focus.worldPos.x + right.x * 8.8 + forward.x * 4.2,
            focus.worldPos.y + 2.0,
            focus.worldPos.z + right.z * 8.8 + forward.z * 4.2,
          );
          targetFov = 40;
          break;
        }
        case 'low_hero': {
          desiredPos.set(
            focus.worldPos.x + forward.x * 4.0 - right.x * 2.5,
            focus.worldPos.y + 0.78,
            focus.worldPos.z + forward.z * 4.0 - right.z * 2.5,
          );
          desiredTarget.set(
            focus.worldPos.x,
            focus.worldPos.y + 1.15,
            focus.worldPos.z,
          );
          targetFov = 48;
          break;
        }
        case 'helicopter': {
          // Stay outside/below canopy height when inside the forest tunnel
          const inTunnelBand =
            (focus.progress01 as number) > 0.13 && (focus.progress01 as number) < 0.32;
          if (inTunnelBand) {
            desiredPos.set(
              focus.worldPos.x - forward.x * 7.5 + right.x * 2.4,
              focus.worldPos.y + 3.4,
              focus.worldPos.z - forward.z * 7.5 + right.z * 2.4,
            );
            targetFov = 58;
          } else {
            const orbit = Math.sin(elapsedSec * 0.45) * 6;
            desiredPos.set(
              focus.worldPos.x - forward.x * 13 + right.x * (14 + orbit),
              focus.worldPos.y + 16.5,
              focus.worldPos.z - forward.z * 13 + right.z * (14 + orbit),
            );
            targetFov = 50;
          }
          break;
        }
        case 'finish_photo': {
          desiredPos.set(
            focus.worldPos.x + right.x * 11.0,
            focus.worldPos.y + 1.8,
            focus.worldPos.z + right.z * 11.0,
          );
          targetFov = 36;
          break;
        }
        case 'chase':
        case 'rear':
        default: {
          const dist = 5.4 + Math.min(1.5, speed * 0.052);
          const height = 2.38 - (isZone ? 0.22 : 0);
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
        const followRate = activeAngle === 'rear' || activeAngle === 'chase' ? 9.5 : 6.4;
        const alpha = Math.min(1, safeDt * followRate);
        currentPos.lerp(desiredPos, alpha);
        currentTarget.lerp(desiredTarget, alpha);
        camera.fov += (targetFov - camera.fov) * Math.min(1, safeDt * 6.0);
      }

      if ((isZone || isSlingshot) && !snapImmediate) {
        const shake = isZone ? 0.05 : 0.032;
        currentPos.x += Math.sin(elapsedSec * 57) * shake;
        currentPos.y += Math.cos(elapsedSec * 49) * shake;
      }

      camera.position.copy(currentPos);
      camera.lookAt(currentTarget);
      camera.updateProjectionMatrix();
    },
  };
};
