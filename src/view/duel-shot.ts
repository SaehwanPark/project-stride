import { framePack } from './pack-shot';
import { MathUtils, Vector3 } from 'three';
import type { CameraCutAngle, RunnerSnapshot } from '@shared/index';

interface CameraPair {
  readonly focus: RunnerSnapshot;
  readonly rival: RunnerSnapshot;
  readonly right: Vector3;
  readonly forward: Vector3;
  readonly field?: readonly RunnerSnapshot[];
  readonly mode: CameraCutAngle;
  /** Defined for the continuous follow → pass → reaction, including caption changes. */
  readonly age?: number;
  readonly aspect: number;
  readonly reduced: boolean;
}

const { smoothstep, clamp, lerp, degToRad, radToDeg } = MathUtils;

// Account for the longest stride as well as the head and the elbow outside a turn.
// Work in world height here. Using only track height counts the banking twice.
const fitPair = (
  right: Vector3,
  forward: Vector3,
  aspect: number,
  side: number,
  back: number,
  x: number,
  z: number,
  eye: number,
  degrees: number,
  opponent?: Vector3,
) => {
  const ax = right.x * side + forward.x * back;
  const az = right.z * side + forward.z * back;
  const depth = Math.hypot(ax, az);
  const dx = ax / depth,
    dz = az / depth;
  const cx = right.x * x + forward.x * z + ax;
  const cz = right.z * x + forward.z * z + az;
  let lo = Infinity,
    hi = -Infinity,
    wide = 0;
  const include = (px: number, py: number, pz: number) => {
    const u = cx - px,
      k = cz - pz;
    const d = Math.max(0.1, u * dx + k * dz);
    const angle = Math.atan2(py - eye, d);
    lo = Math.min(lo, angle);
    hi = Math.max(hi, angle);
    wide = Math.max(wide, Math.abs(u * dz - k * dx) / d);
  };
  const envelope = (px: number, py: number, pz: number) => {
    for (const sign of [1, -1]) {
      for (const stride of [-0.892, 0.829]) {
        include(
          px + stride * forward.x + sign * 0.216 * right.x,
          py - 0.04,
          pz + stride * forward.z + sign * 0.216 * right.z,
        );
      }
      include(
        px + 0.42 * forward.x + sign * 0.262 * right.x,
        py + 1.777,
        pz + 0.42 * forward.z + sign * 0.262 * right.z,
      );
      include(
        px + 0.29 * forward.x + sign * 0.495 * right.x,
        py + 0.972,
        pz + 0.29 * forward.z + sign * 0.495 * right.z,
      );
    }
  };
  envelope(0, 0, 0);
  if (opponent) envelope(opponent.x, opponent.y, opponent.z);
  // Reserve extra ground below the sole for the replay controls.
  const pitch = (lo + hi) * 0.5 - 0.027;
  const center = eye + Math.tan(pitch) * depth;
  const wideFit = wide / Math.max(0.15, (Math.cos(pitch) - 0.08) * aspect * 0.908);
  const aperture = Math.max(
    Math.tan(degToRad(degrees * 0.5)),
    wideFit,
    Math.tan(pitch - lo) / 0.738,
    Math.tan(hi - pitch) / 0.887,
  );
  return { center, fov: radToDeg(2 * Math.atan(aperture)) };
};

// Keep the course tangent horizontal. Following the line between the runners
// turns lateral steering into a false lead as they spread across the road.
function crossTrack(across: number, along: number, aspect: number) {
  const width = Math.abs(across);
  const elevation = degToRad(54);
  const range = 16;
  const height = 1.88 * Math.cos(elevation) + (width + 0.54) * Math.sin(elevation);
  const span = Math.max(height / 0.8, (2.3 + Math.abs(along)) / (0.84 * aspect));
  return {
    x: across / 2,
    y: 0.84 - (0.06 * span) / Math.cos(elevation),
    z: along / 2,
    side: Math.sign(across) * range * Math.cos(elevation),
    back: 0,
    eye: range * Math.sin(elevation),
    fov: radToDeg(2 * Math.atan(span / (2 * range))),
  };
}

export const createDuelShot = () => {
  const offset = new Vector3();
  return ({ focus, rival, field, mode, age, aspect, reduced, forward, right }: CameraPair) => {
    offset.subVectors(rival.worldPos, focus.worldPos);
    // Gradually follow the winner once the runners separate, even at a fork.
    offset.multiplyScalar(1 - smoothstep(offset.length(), 8.6, 16));
    const along = offset.dot(forward),
      across = offset.dot(right);
    const gap = Math.hypot(along, across);
    const aim = (
      angle: number,
      weight: number,
      lead: number,
      lift: number,
      range: number,
      degrees: number,
      sideTarget = 0,
    ) => {
      const x = sideTarget + weight * across,
        z = lead + weight * along;
      const back = Math.cos(angle) * range,
        side = Math.sin(angle) * range;
      const track = right.y * x + forward.y * z;
      const shift = right.y * side + forward.y * back;
      const eye = 0.735 + weight * offset.y + lift + 0.57 * shift;
      const { center, fov } = fitPair(
        right,
        forward,
        aspect,
        side,
        back,
        x,
        z,
        eye,
        degrees,
        weight > 0 ? offset : undefined,
      );
      return { x, y: center - track, z, side, back, eye: eye - center - shift, fov };
    };

    if (age === undefined) {
      const flank = Math.tanh((focus.d + rival.d) * 0.25);
      const rise = 2.31 * (1 - smoothstep(Math.abs(across), 0.1, 2.125));
      if (mode === 'chase')
        return aim(
          -Math.PI - 0.352 * flank,
          0.419,
          0.68,
          2.66 + 0.85 * rise,
          4.8 + 0.66 * gap,
          38.9,
        );
      if (
        mode === 'side_track' &&
        focus.isPlayer &&
        focus.branchId === rival.branchId &&
        focus.lap === rival.lap &&
        focus.aero.tag !== 'slingshot_burst' &&
        Math.abs(across) >= 0.82 &&
        gap < 4.5
      )
        return crossTrack(across, along, aspect);
      // Only the broadcast pair shot comes down to the runners' eyeline.
      // Keep both footprints in fitPair and lift again in single file.
      const level =
        mode === 'side_track' && focus.isPlayer && focus.branchId === rival.branchId
          ? smoothstep(Math.abs(across), 0.38, 1.06) * (1 - smoothstep(gap, 2.77, 4.89))
          : 0;
      // Look down the player's lane. From the opponent's shoulder the
      // player's sideways glance lands on the lens, not the other runner.
      const range = lerp(4.18 + 0.641 * gap, 4.37 + 0.29 * gap, level);
      return aim(
        lerp(-0.347 * flank, Math.atan2(-0.65 * across, range), level),
        0.49,
        0.106,
        lerp(1.04 + rise + 0.225 * gap, 0.69, level),
        range,
        lerp(36.84, 26.86, level),
      );
    }
    const pan = reduced ? 0.43 : smoothstep(age, 0.06, 1.21);
    if (mode === 'low_hero')
      return framePack({ focus, rival, field, reduced, forward, right }, pan, age, aim, offset);
    if (mode === 'chase') return aim(-2.802, 0.412, 0.633, 2.09, 5.02 + 0.64 * gap, 39.3);
    if (mode === 'draft_track') {
      const theta = 1.644 + 0.552 * Math.tanh(0.58 * across);
      return aim(theta, 0.492, 0.158, 1 + 0.141 * gap, 4.41 + 0.651 * gap, 38.3);
    }
    // The actual release side leads the camera before the shoulders cross.
    // A renewed pursuit has no release event. Ease through the centreline.
    const attack = focus.aero.tag === 'slingshot_burst' && focus.aero.targetId === rival.id;
    const rotation = attack
      ? Math.atan2(focus.aero.side * along, -focus.aero.side * across)
      : Math.atan2(-clamp(across, -1, 1) * along, Math.max(0.75, Math.abs(across)));
    const lane = 0.5 * (focus.d + rival.d);
    const edge = smoothstep(Math.abs(lane), 1.475, 3.035);
    const angle = lerp(
      (reduced ? 0.842 : 0.906) * clamp(rotation, -1.15, 1.08),
      -Math.sign(lane) * (0.749 - 0.178 * pan),
      edge,
    );
    const wide = smoothstep(gap, 1.56, 4.86);
    return aim(
      angle,
      0.495,
      0.2,
      0.197 + 0.361 * wide,
      3.93 + 0.366 * gap + edge * 0.41,
      38.53 + wide * 2.77,
    );
  };
};
