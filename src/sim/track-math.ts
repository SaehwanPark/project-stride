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
  readonly surfaceWeights: Readonly<Record<SurfaceType, number>>;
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
  // Pass 1: high-resolution raw Catmull-Rom curve for exact arc-length reparameterization
  const denseCount = Math.max(sampleCount * 4, 384);
  const rawPositions: Vec3[] = [];
  const rawWidths: number[] = [];
  const rawBanks: number[] = [];
  const rawCumS: number[] = [0];

  for (let i = 0; i <= denseCount; i++) {
    const t = i / denseCount;
    const scaled = t * (n - 1);
    const idx = Math.min(Math.floor(scaled), n - 2);
    const u = scaled - idx;

    const p0 = points[Math.max(0, idx - 1)]!;
    const p1 = points[idx]!;
    const p2 = points[Math.min(n - 1, idx + 1)]!;
    const p3 = points[Math.min(n - 1, idx + 2)]!;

    const pos = catmullRom(p0.position, p1.position, p2.position, p3.position, u);
    rawPositions.push(pos);
    rawWidths.push(Math.max(3, catmullRomScalar(p0.width, p1.width, p2.width, p3.width, u)));
    rawBanks.push(catmullRomScalar(p0.bank, p1.bank, p2.bank, p3.bank, u));
    if (i > 0) {
      rawCumS.push(rawCumS[i - 1]! + vecLen(vecSub(pos, rawPositions[i - 1]!)));
    }
  }

  const totalLength = rawCumS[denseCount] ?? 1;

  // Pass 2: uniform arc-length resampling (eliminates 2.3x spacing unevenness & speed jitter)
  const positions: Vec3[] = [];
  const widths: number[] = [];
  const banks: number[] = [];
  let cursor = 0;
  for (let i = 0; i <= sampleCount; i++) {
    const targetS = (i / sampleCount) * totalLength;
    while (cursor < denseCount - 1 && rawCumS[cursor + 1]! < targetS) {
      cursor += 1;
    }
    const s0 = rawCumS[cursor]!;
    const s1 = rawCumS[cursor + 1]!;
    const alpha = Math.max(0, Math.min(1, (targetS - s0) / Math.max(1e-6, s1 - s0)));
    const a = rawPositions[cursor]!;
    const b = rawPositions[cursor + 1]!;
    positions.push({
      x: lerp(a.x, b.x, alpha),
      y: lerp(a.y, b.y, alpha),
      z: lerp(a.z, b.z, alpha),
    });
    widths.push(lerp(rawWidths[cursor]!, rawWidths[cursor + 1]!, alpha));
    banks.push(lerp(rawBanks[cursor]!, rawBanks[cursor + 1]!, alpha));
  }

  let accumS = 0;
  let elevationGain = 0;
  const worldUp: Vec3 = { x: 0, y: 1, z: 0 };
  const rawCurvatures: number[] = [];
  const partial: Omit<SplineSample, 'curvature' | 'surfaceWeights'>[] = [];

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
      curvature = -dYaw / ds;
    }
    rawCurvatures.push(curvature);

    const t = i / sampleCount;
    partial.push({
      t,
      s: asMeters(accumS),
      position: pos,
      forward,
      right,
      up,
      width: asMeters(widths[i]!),
      bank: asRadians(bankAngle),
      slope,
      surface: findSurfaceAtT(surfaces, t),
    });
  }

  // Pass 3: 5-tap Gaussian smoothing on curvature + pre-baked ±10m surface blend weights (O(1) hot path!)
  const partialCount = partial.length;
  const samples: SplineSample[] = partial.map((item, i) => {
    const weights = [1, 2, 4, 2, 1];
    let sum = 0;
    let wSum = 0;
    for (let k = -2; k <= 2; k++) {
      const idx = Math.max(0, Math.min(sampleCount, i + k));
      const w = weights[k + 2]!;
      sum += rawCurvatures[idx]! * w;
      wSum += w;
    }
    const surfWeights: Record<SurfaceType, number> = {
      asphalt: 0,
      dirt: 0,
      turf: 0,
      shallow_water: 0,
      stairs: 0,
    };
    let swSum = 0;
    for (let k = -3; k <= 3; k++) {
      const idx = Math.max(0, Math.min(partialCount - 1, i + k));
      const w = k === 0 ? 3 : 4 - Math.abs(k);
      surfWeights[partial[idx]!.surface] += w;
      swSum += w;
    }
    for (const key of Object.keys(surfWeights) as SurfaceType[]) {
      surfWeights[key] /= swSum;
    }
    return { ...item, curvature: sum / wSum, surfaceWeights: surfWeights };
  });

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
    const compiled = compileBranch(spec, samples, totalLength);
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

const smoothstep01 = (t: number): number => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

/**
 * Rebuilds a SplineSample array from world positions, widths, and banks so
 * tangent/right/up/slope/curvature are strictly consistent after C1 blending.
 */
const rebuildSamplesFromGeometry = (
  positions: readonly Vec3[],
  widths: readonly number[],
  banks: readonly number[],
  surfaces: readonly SurfaceSegment[],
): { samples: SplineSample[]; totalLength: number } => {
  const count = positions.length - 1;
  let accumS = 0;
  const worldUp: Vec3 = { x: 0, y: 1, z: 0 };
  const rawCurvatures: number[] = [];
  const partial: Omit<SplineSample, 'curvature' | 'surfaceWeights'>[] = [];

  for (let i = 0; i <= count; i++) {
    const pos = positions[i]!;
    const prevPos = positions[Math.max(0, i - 1)]!;
    const nextPos = positions[Math.min(count, i + 1)]!;
    if (i > 0) accumS += vecLen(vecSub(pos, prevPos));

    const forward = vecNormalize(vecSub(nextPos, prevPos), { x: 0, y: 0, z: -1 });
    const rawRight = vecNormalize(vecCross(forward, worldUp), { x: 1, y: 0, z: 0 });
    const rawUp = vecNormalize(vecCross(rawRight, forward), worldUp);
    const bankAngle = banks[i]!;
    const cosB = Math.cos(bankAngle);
    const sinB = Math.sin(bankAngle);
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

    let curvature = 0;
    if (i > 0 && i < count) {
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
      const ds = Math.max(0.25, vecLen(vecSub(nextPos, prevPos)) * 0.5);
      curvature = -Math.atan2(crossY, dot) / ds;
    }
    rawCurvatures.push(curvature);

    const t = i / Math.max(1, count);
    partial.push({
      t,
      s: asMeters(accumS),
      position: pos,
      forward,
      right,
      up,
      width: asMeters(widths[i]!),
      bank: asRadians(bankAngle),
      slope,
      surface: findSurfaceAtT(surfaces, t),
    });
  }

  const samples: SplineSample[] = partial.map((item, i) => {
    const kWeights = [1, 2, 4, 2, 1];
    let cSum = 0;
    let cwSum = 0;
    for (let k = -2; k <= 2; k++) {
      const idx = Math.max(0, Math.min(count, i + k));
      cSum += rawCurvatures[idx]! * kWeights[k + 2]!;
      cwSum += kWeights[k + 2]!;
    }
    const surfWeights: Record<SurfaceType, number> = {
      asphalt: 0,
      dirt: 0,
      turf: 0,
      shallow_water: 0,
      stairs: 0,
    };
    let swSum = 0;
    for (let k = -3; k <= 3; k++) {
      const idx = Math.max(0, Math.min(count, i + k));
      const w = k === 0 ? 3 : 4 - Math.abs(k);
      surfWeights[partial[idx]!.surface] += w;
      swSum += w;
    }
    for (const key of Object.keys(surfWeights) as SurfaceType[]) {
      surfWeights[key] /= swSum;
    }
    return { ...item, curvature: cSum / cwSum, surfaceWeights: surfWeights };
  });

  return { samples, totalLength: accumS };
};

// Share a contact plane while the fork overlaps the banked main deck. Preserve the
// measured racing line, distances, curvature and grade used by the pacing model.
const joinBank = (
  sample: SplineSample,
  main: readonly SplineSample[],
  origin: SplineSample,
): SplineSample => {
  let near = origin;
  for (let i = 0; i < 3; i++) {
    const delta = vecSub(sample.position, near.position);
    const advance = delta.x * near.forward.x + delta.z * near.forward.z;
    near = interpolateSampleAtS(main, near.s + advance);
  }
  const delta = vecSub(sample.position, near.position);
  const side = Math.abs(delta.x * near.right.x + delta.z * near.right.z);
  const gap = side - 0.5 * (near.width + sample.width);
  if (gap >= 14 || near.up.y < 0.5) return sample;
  const blend = 1 - smoothstep01(gap / 14);
  const rise = (v: Vec3) => -(near.up.x * v.x + near.up.z * v.z) / near.up.y;
  const onBank = (v: Vec3) => vecNormalize({ ...v, y: lerp(v.y, rise(v), blend) }, v);
  const forward = onBank(sample.forward);
  const right = onBank(sample.right);
  return {
    ...sample,
    position: { ...sample.position, y: lerp(sample.position.y, near.position.y + rise(delta), blend) },
    forward,
    right,
    up: vecNormalize(vecCross(right, forward), sample.up),
  };
};

const compileBranch = (
  spec: BranchSpec,
  mainSamples: readonly SplineSample[],
  mainLength: number,
): CompiledBranch => {
  // Snap endpoints directly onto main track forkT/mergeT coordinates (0.00m seam gap!)
  const forkSample = interpolateSampleAtS(mainSamples, spec.forkT * mainLength);
  const mergeSample = interpolateSampleAtS(mainSamples, spec.mergeT * mainLength);
  const snappedPoints = spec.points.map((pt, idx) => {
    if (idx === 0) {
      return { position: forkSample.position, width: forkSample.width, bank: forkSample.bank };
    }
    if (idx === spec.points.length - 1) {
      return { position: mergeSample.position, width: mergeSample.width, bank: mergeSample.bank };
    }
    return pt;
  });

  const base = sampleRawPolyline(
    snappedPoints,
    DEFAULT_BRANCH_SAMPLES,
    spec.surfaces,
  );

  // C1 tangent + width + bank blend over the first/last ~38m so fork/merge angle jump = 0°
  // and lateral runner coordinate `d` never gets clamped or teleported on transition!
  const blendLen = Math.min(42, base.totalLength * 0.28);
  const bPositions: Vec3[] = [];
  const bWidths: number[] = [];
  const bBanks: number[] = [];

  for (let i = 0; i < base.samples.length; i++) {
    const bs = base.samples[i]!;
    const s = bs.s as number;
    const distEnd = base.totalLength - s;
    let pos = bs.position;
    let width = bs.width as number;
    let bank = bs.bank as number;

    if (s < blendLen) {
      const u = smoothstep01(s / blendLen);
      const leadPos = vecAdd(forkSample.position, vecScale(forkSample.forward, s));
      pos = {
        x: lerp(leadPos.x, pos.x, u),
        y: lerp(leadPos.y, pos.y, u),
        z: lerp(leadPos.z, pos.z, u),
      };
      width = lerp(forkSample.width as number, width, u);
      bank = lerp(forkSample.bank as number, bank, u);
    } else if (distEnd < blendLen) {
      const u = smoothstep01(distEnd / blendLen);
      const tailPos = vecSub(mergeSample.position, vecScale(mergeSample.forward, distEnd));
      pos = {
        x: lerp(tailPos.x, pos.x, u),
        y: lerp(tailPos.y, pos.y, u),
        z: lerp(tailPos.z, pos.z, u),
      };
      width = lerp(mergeSample.width as number, width, u);
      bank = lerp(mergeSample.bank as number, bank, u);
    }
    bPositions.push(pos);
    bWidths.push(width);
    bBanks.push(bank);
  }

  const rebuilt = rebuildSamplesFromGeometry(bPositions, bWidths, bBanks, spec.surfaces);
  // Enforce exact main frame at i=0 and i=last so transition jump is literally 0.000m / 0.0°
  const finalSamples = rebuilt.samples.map((item, idx) => {
    if (idx === 0) {
      return {
        ...item,
        position: forkSample.position,
        forward: forkSample.forward,
        right: forkSample.right,
        up: forkSample.up,
        width: forkSample.width,
        bank: forkSample.bank,
        slope: forkSample.slope,
      };
    }
    if (idx === rebuilt.samples.length - 1) {
      return {
        ...item,
        position: mergeSample.position,
        forward: mergeSample.forward,
        right: mergeSample.right,
        up: mergeSample.up,
        width: mergeSample.width,
        bank: mergeSample.bank,
        slope: mergeSample.slope,
      };
    }
    if (item.s < 52) return joinBank(item, mainSamples, forkSample);
    if (rebuilt.totalLength - item.s < 52) return joinBank(item, mainSamples, mergeSample);
    return item;
  });

  return {
    id: spec.id,
    labelKo: spec.labelKo,
    isShortcut: spec.isShortcut,
    forkT: spec.forkT,
    mergeT: spec.mergeT,
    forkS: asMeters(spec.forkT * mainLength),
    mergeS: asMeters(spec.mergeT * mainLength),
    side: spec.side,
    length: asMeters(rebuilt.totalLength),
    samples: finalSamples,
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

  const surfaceWeights: Record<SurfaceType, number> = {
    asphalt: lerp(a.surfaceWeights.asphalt, b.surfaceWeights.asphalt, u),
    dirt: lerp(a.surfaceWeights.dirt, b.surfaceWeights.dirt, u),
    turf: lerp(a.surfaceWeights.turf, b.surfaceWeights.turf, u),
    shallow_water: lerp(a.surfaceWeights.shallow_water, b.surfaceWeights.shallow_water, u),
    stairs: lerp(a.surfaceWeights.stairs, b.surfaceWeights.stairs, u),
  };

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
    surfaceWeights,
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
  // Open 1-lap tracks clamp cleanly at start/finish instead of wrapping across an open gap
  return interpolateSampleAtS(
    track.samples,
    s,
    track.laps > 1 ? track.totalLength : undefined,
  );
};

/** O(1) dot product reading pre-baked surface transition weights from a SplineSample. */
export const evalBlendedSurfaceFactor = (
  sample: SplineSample,
  table: Readonly<Record<SurfaceType, number>>,
): number => {
  const w = sample.surfaceWeights;
  return (
    w.asphalt * table.asphalt +
    w.dirt * table.dirt +
    w.turf * table.turf +
    w.shallow_water * table.shallow_water +
    w.stairs * table.stairs
  );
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
