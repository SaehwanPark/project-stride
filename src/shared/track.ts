import {
  asBranchId,
  asMeters,
  asRadians,
  asStageId,
  type BranchId,
  type Meters,
  type Radians,
  type StageId,
} from './branded';
import { err, ok, type Result } from './result';
import { ALL_SURFACES, type SurfaceType, type Vec3 } from './types';

export interface TrackControlPoint {
  readonly position: Vec3;
  readonly width: Meters;
  /** Banking angle in radians (positive banks right) */
  readonly bank: Radians;
}

export interface SurfaceSegment {
  readonly startT: number; // 0..1 normalized along branch
  readonly endT: number;
  readonly surface: SurfaceType;
}

export interface TunnelSection {
  readonly startT: number;
  readonly endT: number;
  readonly height: Meters;
  readonly style: 'forest_canopy' | 'stone_tunnel';
}

export interface BranchSpec {
  readonly id: BranchId;
  readonly labelKo: string;
  /** Main track normalized progress where branch forks */
  readonly forkT: number;
  /** Main track normalized progress where branch rejoins */
  readonly mergeT: number;
  /** Control points from fork to merge */
  readonly points: readonly TrackControlPoint[];
  readonly surfaces: readonly SurfaceSegment[];
  readonly isShortcut: boolean;
  /** Optional lateral entrance side on main track (-1 left, +1 right) */
  readonly side: -1 | 1;
}

export type PropKind =
  | 'start_gate'
  | 'guardrail'
  | 'bridge_pillar'
  | 'torii_gate'
  | 'grandstand'
  | 'lantern'
  | 'stairs_step';

export interface PropAnchor {
  readonly kind: PropKind;
  readonly branchId: BranchId;
  readonly t: number;
  /** Lateral offset in meters relative to centerline (0 = centered) */
  readonly lateralOffset: Meters;
  readonly scale: number;
  readonly yawOffset: Radians;
}

export interface StageDefinition {
  readonly id: StageId;
  readonly nameKo: string;
  readonly nameEn: string;
  readonly descriptionKo: string;
  readonly laps: number;
  readonly points: readonly TrackControlPoint[];
  readonly surfaces: readonly SurfaceSegment[];
  readonly tunnels: readonly TunnelSection[];
  readonly branches: readonly BranchSpec[];
  readonly props: readonly PropAnchor[];
  readonly biome: 'coastal_shrine' | 'sunset_harbor' | 'test_oval';
}

export interface TrackValidationError {
  readonly field: string;
  readonly message: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isFiniteNumber = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v);

const isSurfaceType = (v: unknown): v is SurfaceType =>
  typeof v === 'string' && (ALL_SURFACES as readonly string[]).includes(v);

const PROP_KINDS: readonly PropKind[] = [
  'start_gate',
  'guardrail',
  'bridge_pillar',
  'torii_gate',
  'grandstand',
  'lantern',
  'stairs_step',
];

const isPropKind = (v: unknown): v is PropKind =>
  typeof v === 'string' && (PROP_KINDS as readonly string[]).includes(v);

const parseControlPoint = (
  raw: unknown,
  field: string,
): Result<TrackControlPoint, TrackValidationError> => {
  if (!isRecord(raw) || !isRecord(raw.position)) {
    return err({ field, message: 'Expected control point object with position' });
  }
  const { x, y, z } = raw.position;
  if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(z)) {
    return err({ field: `${field}.position`, message: 'Expected finite x, y, z numbers' });
  }
  if (!isFiniteNumber(raw.width) || raw.width < 2) {
    return err({ field: `${field}.width`, message: 'Expected width >= 2 meters' });
  }
  const bank = raw.bank ?? 0;
  if (!isFiniteNumber(bank) || Math.abs(bank) > 0.7) {
    return err({ field: `${field}.bank`, message: 'Expected bank within [-0.7, 0.7] rad' });
  }
  return ok({
    position: { x, y, z },
    width: asMeters(raw.width),
    bank: asRadians(bank),
  });
};

const parseSurfaces = (
  raw: unknown,
  field: string,
): Result<SurfaceSegment[], TrackValidationError> => {
  if (!Array.isArray(raw) || raw.length === 0) {
    return err({ field, message: 'Expected non-empty surfaces array' });
  }
  const segments: SurfaceSegment[] = [];
  for (let i = 0; i < raw.length; i++) {
    const seg = raw[i];
    if (!isRecord(seg)) {
      return err({ field: `${field}[${i}]`, message: 'Expected surface segment object' });
    }
    if (
      !isFiniteNumber(seg.startT) ||
      !isFiniteNumber(seg.endT) ||
      seg.startT < 0 ||
      seg.endT > 1 ||
      seg.endT <= seg.startT
    ) {
      return err({
        field: `${field}[${i}]`,
        message: 'Expected 0 <= startT < endT <= 1',
      });
    }
    if (!isSurfaceType(seg.surface)) {
      return err({
        field: `${field}[${i}].surface`,
        message: `Unknown surface type: ${String(seg.surface)}`,
      });
    }
    segments.push({ startT: seg.startT, endT: seg.endT, surface: seg.surface });
  }
  return ok(segments);
};

export const parseStageDefinition = (
  raw: unknown,
): Result<StageDefinition, TrackValidationError> => {
  if (!isRecord(raw)) {
    return err({ field: 'root', message: 'Expected stage JSON object' });
  }
  if (typeof raw.id !== 'string' || raw.id.length === 0) {
    return err({ field: 'id', message: 'Expected non-empty stage id' });
  }
  if (typeof raw.nameKo !== 'string' || typeof raw.nameEn !== 'string') {
    return err({ field: 'name', message: 'Expected nameKo and nameEn strings' });
  }
  const laps = raw.laps ?? 1;
  if (!isFiniteNumber(laps) || laps < 1 || !Number.isInteger(laps)) {
    return err({ field: 'laps', message: 'Expected positive integer laps' });
  }
  if (!Array.isArray(raw.points) || raw.points.length < 4) {
    return err({ field: 'points', message: 'Expected at least 4 control points' });
  }
  const points: TrackControlPoint[] = [];
  for (let i = 0; i < raw.points.length; i++) {
    const parsed = parseControlPoint(raw.points[i], `points[${i}]`);
    if (!parsed.ok) return parsed;
    points.push(parsed.value);
  }
  const surfaces = parseSurfaces(raw.surfaces, 'surfaces');
  if (!surfaces.ok) return surfaces;

  const tunnels: TunnelSection[] = [];
  if (Array.isArray(raw.tunnels)) {
    for (let i = 0; i < raw.tunnels.length; i++) {
      const t = raw.tunnels[i];
      if (
        !isRecord(t) ||
        !isFiniteNumber(t.startT) ||
        !isFiniteNumber(t.endT) ||
        !isFiniteNumber(t.height)
      ) {
        return err({ field: `tunnels[${i}]`, message: 'Invalid tunnel section' });
      }
      const style = t.style === 'stone_tunnel' ? 'stone_tunnel' : 'forest_canopy';
      tunnels.push({
        startT: t.startT,
        endT: t.endT,
        height: asMeters(t.height),
        style,
      });
    }
  }

  const branches: BranchSpec[] = [];
  if (Array.isArray(raw.branches)) {
    for (let i = 0; i < raw.branches.length; i++) {
      const b = raw.branches[i];
      if (!isRecord(b) || typeof b.id !== 'string' || typeof b.labelKo !== 'string') {
        return err({ field: `branches[${i}]`, message: 'Invalid branch metadata' });
      }
      if (
        !isFiniteNumber(b.forkT) ||
        !isFiniteNumber(b.mergeT) ||
        b.forkT <= 0 ||
        b.mergeT >= 1 ||
        b.mergeT <= b.forkT
      ) {
        return err({ field: `branches[${i}]`, message: 'Invalid forkT/mergeT range' });
      }
      if (!Array.isArray(b.points) || b.points.length < 3) {
        return err({ field: `branches[${i}].points`, message: 'Need >= 3 branch points' });
      }
      const branchPoints: TrackControlPoint[] = [];
      for (let j = 0; j < b.points.length; j++) {
        const bp = parseControlPoint(b.points[j], `branches[${i}].points[${j}]`);
        if (!bp.ok) return bp;
        branchPoints.push(bp.value);
      }
      const bSurfaces = parseSurfaces(b.surfaces, `branches[${i}].surfaces`);
      if (!bSurfaces.ok) return bSurfaces;
      branches.push({
        id: asBranchId(b.id),
        labelKo: b.labelKo,
        forkT: b.forkT,
        mergeT: b.mergeT,
        points: branchPoints,
        surfaces: bSurfaces.value,
        isShortcut: Boolean(b.isShortcut),
        side: b.side === -1 ? -1 : 1,
      });
    }
  }

  const props: PropAnchor[] = [];
  if (Array.isArray(raw.props)) {
    for (let i = 0; i < raw.props.length; i++) {
      const p = raw.props[i];
      if (!isRecord(p) || !isPropKind(p.kind) || !isFiniteNumber(p.t)) {
        return err({ field: `props[${i}]`, message: 'Invalid prop anchor' });
      }
      props.push({
        kind: p.kind,
        branchId: asBranchId(typeof p.branchId === 'string' ? p.branchId : 'main'),
        t: p.t,
        lateralOffset: asMeters(isFiniteNumber(p.lateralOffset) ? p.lateralOffset : 0),
        scale: isFiniteNumber(p.scale) ? p.scale : 1,
        yawOffset: asRadians(isFiniteNumber(p.yawOffset) ? p.yawOffset : 0),
      });
    }
  }

  const biome = raw.biome === 'test_oval' || raw.biome === 'sunset_harbor'
    ? raw.biome : 'coastal_shrine';
  return ok({
    id: asStageId(raw.id),
    nameKo: raw.nameKo,
    nameEn: raw.nameEn,
    descriptionKo: typeof raw.descriptionKo === 'string' ? raw.descriptionKo : '',
    laps,
    points,
    surfaces: surfaces.value,
    tunnels,
    branches,
    props,
    biome,
  });
};
