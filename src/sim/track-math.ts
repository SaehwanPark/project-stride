import {
  asMeters,
  asRadians,
  type BranchId,
  type Meters,
  type Radians,
  type StageId,
} from '@shared/branded';
import type {
  BranchSpec,
  PropAnchor,
  StageDefinition,
  SurfaceSegment,
  TunnelSection,
} from '@shared/track';
import type { SurfaceType, Vec3 } from '@shared/types';
import { DEFAULT_BRANCH_SAMPLES, DEFAULT_TRACK_SAMPLES } from './constants';

export interface SplineSample {
  readonly t: number;
  readonly s: Meters;
  readonly position: Vec3;
  readonly forward: Vec3;
  readonly right: Vec3;
  readonly up: Vec3;
  readonly width: Meters;
  readonly bank: Radians;
  readonly slope: number;
  readonly curvature: number;
  readonly surface: SurfaceType;
}

export interface CompiledBranch {
  readonly id: BranchId;
  readonly labelKo: string;
  readonly isShortcut: boolean;
  readonly forkT: number;
  readonly mergeT: number;
  readonly forkS: Meters;
  readonly mergeS: Meters;
  readonly side: -1 | 1;
  readonly length: Meters;
  readonly samples: readonly SplineSample[];
}

export interface CompiledTrack {
  readonly id: StageId;
  readonly nameKo: string;
  readonly nameEn: string;
  readonly descriptionKo: string;
  readonly laps: number;
  readonly totalLength: Meters;
  readonly elevationGain: Meters;
  readonly biome: StageDefinition['biome'];
  readonly samples: readonly SplineSample[];
  readonly branches: ReadonlyMap<BranchId, CompiledBranch>;
  readonly branchList: readonly CompiledBranch[];
  readonly tunnels: readonly TunnelSection[];
  readonly props: readonly PropAnchor[];
  readonly surfaceBreakdown: Readonly<Record<SurfaceType, number>>;
}

const vecAdd = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
const vecSub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const vecScale = (a: Vec3, s: number): Vec3 => ({ x: a.x * s, y: a.y * s, z: a.z * s });
const vecLen = (a: Vec3): number => Math.hypot(a.x, a.y, a.z);

const vecNormalize = (a: Vec3, fallback: Vec3): Vec3 => {
  const len = vecLen(a);
  if (len < 1e-6) return fallback;
  return { x: a.x / len, y: a.y / len, z: a.z / len };
};

const vecCross = (a: Vec3, b: Vec3): Vec3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const catmullRom = (p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, u: number): Vec3 => {
  const u2 = u * u;
  const u3 = u2 * u;
  const c0 = -0.5 * u3 + u2 - 0.5 * u;
  const c1 = 1.5 * u3 - 2.5 * u2 + 1.0;
  const c2 = -1.5 * u3 + 2.0 * u2 + 0.5 * u;
  const c3 = 0.5 * u3 - 0.5 * u2;
  return {
    x: p0.x * c0 + p1.x * c1 + p2.x * c2 + p3.x * c3,
    y: p0.y * c0 + p1.y * c1 + p2.y * c2 + p3.y * c3,
    z: p0.z * c0 + p1.z * c1 + p2.z * c2 + p3.z * c3,
  };
};

const catmullRomScalar = (
  p0: number,
  p1: number,
  p2: number,
  p3: number,
  u: number,
): number => {
  const u2 = u * u;
  const u3 = u2 * u;
  return (
    p0 * (-0.5 * u3 + u2 - 0.5 * u) +
    p1 * (1.5 * u3 - 2.5 * u2 + 1.0) +
    p2 * (-1.5 * u3 + 2.0 * u2 + 0.5 * u) +
    p3 * (0.5 * u3 - 0.5 * u2)
  );
};

const findSurfaceAtT = (segments: readonly SurfaceSegment[], t: number): SurfaceType => {
  for (const seg of segments) {
    if (t >= seg.startT && t <= seg.endT) {
      return seg.surface;
    }
  }
  return segments[0]?.surface ?? 'asphalt';
};

const sampleRawPolyline = (
  points: readonly { position: Vec3; width: number; bank: number }[],
  sampleCount: number,
  surfaces: readonly SurfaceSegment[],
): { samples: SplineSample[]; totalLength: number; elevationGain: number } => {
  const n = points.length;
  const positions: Vec3[] = [];
  const widths: number[] = [];
  const banks: number[] = [];

  for (let i = 0; i <= sampleCount; i++) {
    const t = i / sampleCount;
    const scaled = t * (n - 1);
    const idx = Math.min(Math.floor(scaled), n - 2);
    const u = scaled - idx;

    const p0 = points[Math.max(0, idx - 1)]!;
    const p1 = points[idx]!;
    const p2 = points[Math.min(n - 1, idx + 1)]!;
    const p3 = points[Math.min(n - 1, idx + 2)]!;

    positions.push(catmullRom(p0.position, p1.position, p2.position, p3.position, u));
    widths.push(Math.max(3, catmullRomScalar(p0.width, p1.width, p2.width, p3.width, u)));
    banks.push(catmullRomScalar(p0.bank, p1.bank, p2.bank, p3.bank, u));
  }

  let accumS = 0;
  let elevationGain = 0;
  const worldUp: Vec3 = { x: 0, y: 1, z: 0 };
  const samples: SplineSample[] = [];

  for (let i = 0; i <= sampleCount; i++) {
    const pos = positions[i]!;
    const prevPos = positions[Math.max(0, i - 1)]!;
    const nextPos = positions[Math.min(sampleCount, i + 1)]!;

    if (i > 0) {
      const segVec = vecSub(pos, prevPos);
      accumS += vecLen(segVec);
      if (segVec.y > 0) elevationGain += segVec.y;
    }

    const forward = vecNormalize(vecSub(nextPos, prevPos), { x: 0, y: 0, z: -1 });
    const rawRight = vecNormalize(vecCross(forward, worldUp), { x: 1, y: 0, z: 0 });
    const rawUp = vecNormalize(vecCross(rawRight, forward), worldUp);

    const bankAngle = banks[i]!;
    const cosB = Math.cos(bankAngle);
    const sinB = Math.sin(bankAngle);

    // Positive bank tilts right side down slightly to carry cornering centripetal force.
    const right = vecNormalize(
      vecSub(vecScale(rawRight, cosB), vecScale(rawUp, sinB)),
      rawRight,
    );
    const up = vecNormalize(
      vecAdd(vecScale(rawUp, cosB), vecScale(rawRight, sinB)),
      rawUp,
    );

    const horizLen = Math.max(1e-4, Math.hypot(forward.x, forward.z));
    const slope = forward.y / horizLen;

    // Signed horizontal curvature estimate (positive = turning right)
    let curvature = 0;
    if (i > 0 && i < sampleCount) {
      const v1 = vecNormalize(
        { x: pos.x - prevPos.x, y: 0, z: pos.z - prevPos.z },
        { x: 0, y: 0, z: -1 },
      );
      const v2 = vecNormalize(
        { x: nextPos.x - pos.x, y: 0, z: nextPos.z - pos.z },
        { x: 0, y: 0, z: -1 },
      );
      const crossY = v1.x * v2.z - v1.z * v2.x;
      const dot = Math.max(-1, Math.min(1, v1.x * v2.x + v1.z * v2.z));
      const dYaw = Math.atan2(crossY, dot);
      const ds = Math.max(0.25, vecLen(vecSub(nextPos, prevPos)) * 0.5);
      // Right-hand Y-up: turning right yields negative crossY from v1 x v2 when heading -Z.
      curvature = -dYaw / ds;
    }

    const t = i / sampleCount;
    samples.push({
      t,
      s: asMeters(accumS),
      position: pos,
      forward,
      right,
      up,
      width: asMeters(widths[i]!),
      bank: asRadians(bankAngle),
      slope,
      curvature,
      surface: findSurfaceAtT(surfaces, t),
    });
  }

  return { samples, totalLength: accumS, elevationGain };
};

export const compileTrack = (stage: StageDefinition): CompiledTrack => {
  const { samples, totalLength, elevationGain } = sampleRawPolyline(
    stage.points,
    DEFAULT_TRACK_SAMPLES,
    stage.surfaces,
  );

  const branches = new Map<BranchId, CompiledBranch>();
  const branchList: CompiledBranch[] = [];

  for (const spec of stage.branches) {
    const compiled = compileBranch(spec, totalLength);
    branches.set(compiled.id, compiled);
    branchList.push(compiled);
  }

  const surfaceCounts: Record<SurfaceType, number> = {
    asphalt: 0,
    dirt: 0,
    turf: 0,
    shallow_water: 0,
    stairs: 0,
  };
  for (const s of samples) {
    surfaceCounts[s.surface] += 1;
  }
  const denom = Math.max(1, samples.length);
  const surfaceBreakdown: Record<SurfaceType, number> = {
    asphalt: surfaceCounts.asphalt / denom,
    dirt: surfaceCounts.dirt / denom,
    turf: surfaceCounts.turf / denom,
    shallow_water: surfaceCounts.shallow_water / denom,
    stairs: surfaceCounts.stairs / denom,
  };

  return {
    id: stage.id,
    nameKo: stage.nameKo,
    nameEn: stage.nameEn,
    descriptionKo: stage.descriptionKo,
    laps: stage.laps,
    totalLength: asMeters(totalLength),
    elevationGain: asMeters(elevationGain),
    biome: stage.biome,
    samples,
    branches,
    branchList,
    tunnels: stage.tunnels,
    props: stage.props,
    surfaceBreakdown,
  };
};

const compileBranch = (spec: BranchSpec, mainLength: number): CompiledBranch => {
  const { samples, totalLength } = sampleRawPolyline(
    spec.points,
    DEFAULT_BRANCH_SAMPLES,
    spec.surfaces,
  );
  return {
    id: spec.id,
    labelKo: spec.labelKo,
    isShortcut: spec.isShortcut,
    forkT: spec.forkT,
    mergeT: spec.mergeT,
    forkS: asMeters(spec.forkT * mainLength),
    mergeS: asMeters(spec.mergeT * mainLength),
    side: spec.side,
    length: asMeters(totalLength),
    samples,
  };
};

export const interpolateSampleAtS = (
  samples: readonly SplineSample[],
  s: number,
  wrapLength?: number,
): SplineSample => {
  const last = samples[samples.length - 1]!;
  if (samples.length < 2) return last;

  const length = wrapLength ?? (last.s as number);
  let clampedS = s;
  if (wrapLength !== undefined && length > 0) {
    clampedS = ((s % length) + length) % length;
  } else {
    clampedS = Math.max(0, Math.min(length, s));
  }

  let lo = 0;
  let hi = samples.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if ((samples[mid]!.s as number) <= clampedS) {
      lo = mid;
    } else {
      hi = mid;
    }
  }

  const a = samples[lo]!;
  const b = samples[hi]!;
  const span = Math.max(1e-6, (b.s as number) - (a.s as number));
  const u = Math.max(0, Math.min(1, (clampedS - (a.s as number)) / span));

  const forward = vecNormalize(
    {
      x: lerp(a.forward.x, b.forward.x, u),
      y: lerp(a.forward.y, b.forward.y, u),
      z: lerp(a.forward.z, b.forward.z, u),
    },
    a.forward,
  );
  const right = vecNormalize(
    {
      x: lerp(a.right.x, b.right.x, u),
      y: lerp(a.right.y, b.right.y, u),
      z: lerp(a.right.z, b.right.z, u),
    },
    a.right,
  );
  const up = vecNormalize(vecCross(right, forward), a.up);

  return {
    t: lerp(a.t, b.t, u),
    s: asMeters(clampedS),
    position: {
      x: lerp(a.position.x, b.position.x, u),
      y: lerp(a.position.y, b.position.y, u),
      z: lerp(a.position.z, b.position.z, u),
    },
    forward,
    right,
    up,
    width: asMeters(lerp(a.width, b.width, u)),
    bank: asRadians(lerp(a.bank, b.bank, u)),
    slope: lerp(a.slope, b.slope, u),
    curvature: lerp(a.curvature, b.curvature, u),
    surface: u < 0.5 ? a.surface : b.surface,
  };
};

export const sampleTrackAt = (
  track: CompiledTrack,
  branchId: BranchId,
  s: number,
): SplineSample => {
  const branch = track.branches.get(branchId);
  if (branch) {
    return interpolateSampleAtS(branch.samples, s);
  }
  return interpolateSampleAtS(track.samples, s, track.totalLength);
};

export const sampleTrackAtNormalizedT = (
  track: CompiledTrack,
  branchId: BranchId,
  t: number,
): SplineSample => {
  const clamped = Math.max(0, Math.min(1, t));
  const branch = track.branches.get(branchId);
  if (branch) {
    return interpolateSampleAtS(branch.samples, clamped * branch.length);
  }
  return interpolateSampleAtS(track.samples, clamped * track.totalLength);
};

export const trackToWorldPos = (sample: SplineSample, d: number): Vec3 => ({
  x: sample.position.x + sample.right.x * d,
  y: sample.position.y + sample.right.y * d,
  z: sample.position.z + sample.right.z * d,
});

export const headingYawFromForward = (forward: Vec3): Radians =>
  asRadians(Math.atan2(forward.x, forward.z));

export const isInTunnel = (track: CompiledTrack, t: number): TunnelSection | null => {
  for (const tunnel of track.tunnels) {
    if (t >= tunnel.startT && t <= tunnel.endT) {
      return tunnel;
    }
  }
  return null;
};

/** Compute effective main-track equivalent s for ranking across shortcut branches. */
export const effectiveMainS = (
  track: CompiledTrack,
  branchId: BranchId,
  s: number,
): number => {
  const branch = track.branches.get(branchId);
  if (!branch) return s;
  const frac = Math.max(0, Math.min(1, s / Math.max(1, branch.length)));
  return lerp(branch.forkS, branch.mergeS, frac);
};
