import { asMeters, asMps, clampRatio01, type StrideLoad, type WorldSnapshot } from '@shared/index';
import { SIM_DT, type SimState } from '@sim/index';

const lerpNum = (a: number, b: number, t: number): number => a + (b - a) * t;
const lerpAngle = (a: number, b: number, t: number): number =>
  a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t;
const lerpNormVec = (
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
  t: number,
): { x: number; y: number; z: number } => {
  const x = lerpNum(a.x, b.x, t);
  const y = lerpNum(a.y, b.y, t);
  const z = lerpNum(a.z, b.z, t);
  const len = Math.hypot(x, y, z) || 1;
  return { x: x / len, y: y / len, z: z / len };
};
// Keep the visible race and a personal replay at the same fractional step.
export function betweenFrames(
  prevSimState: SimState,
  currSnap: WorldSnapshot,
  interpAlpha: number,
): WorldSnapshot {
  if (interpAlpha >= 0.999 || prevSimState.tick === currSnap.tick) return currSnap;
  const alpha = Math.max(0, Math.min(1, interpAlpha));
  return {
    ...currSnap,
    elapsedSec: lerpNum(prevSimState.tick * SIM_DT, currSnap.elapsedSec, alpha),
    runners: currSnap.runners.map((cr, idx) => {
      const pr = prevSimState.runners[idx];
      if (!pr || pr.id !== cr.id) return cr;
      const jumpDist = Math.hypot(
        cr.worldPos.x - pr.worldPos.x,
        cr.worldPos.y - pr.worldPos.y,
        cr.worldPos.z - pr.worldPos.z,
      );
      if (jumpDist > 6.0) return cr;
      const signed = (key: keyof StrideLoad) =>
        lerpNum(pr.strideLoad?.[key] ?? 0, cr.strideLoad?.[key] ?? 0, alpha);
      const load = (key: keyof StrideLoad) => clampRatio01(signed(key));
      return {
        ...cr,
        strideLoad: cr.strideLoad && {
          shelter: load('shelter'),
          accelerate: load('accelerate'),
          brake: load('brake'),
          ...(cr.strideLoad.brakePosture === undefined
            ? {}
            : { brakePosture: load('brakePosture') }),
          spurt: load('spurt'),
          fatigue: load('fatigue'),
          contest: signed('contest'),
          ...(cr.strideLoad.look === undefined
            ? {}
            : { look: signed('look'), chin: signed('chin'), chase: signed('chase') }),
        },
        // An interpolated shoe can still be approaching the next tick's
        // strike. Keep the previous event until the corresponding half-cycle.
        lastContact:
          cr.isPlayer &&
          cr.lastContact?.pushOff !== 'start' &&
          Math.floor(lerpNum(pr.stridePhase, cr.stridePhase, alpha) / Math.PI) <
            Math.floor(cr.stridePhase / Math.PI)
            ? pr.lastContact
            : cr.lastContact,
        // Keep the stance prediction on the same time sample as the visible ankle.
        // A new lap or a branch transition resets the spline coordinate.
        s:
          cr.branchId === pr.branchId && Math.abs(cr.s - pr.s) < 6
            ? asMeters(lerpNum(pr.s, cr.s, alpha))
            : cr.s,
        // At a merge the new station is already a full tick ahead. Subtract
        // the untravelled fraction before predicting the landing tread.
        pathOffset: asMeters(
          lerpNum(pr.avoidance?.offset ?? 0, cr.pathOffset ?? 0, alpha) -
            (cr.branchId !== pr.branchId || cr.lap !== pr.lap
              ? cr.speed * SIM_DT * (1 - alpha)
              : 0),
        ),
        d: asMeters(lerpNum(pr.avoidance?.d ?? pr.d, cr.d, alpha)),
        worldPos: {
          x: lerpNum(pr.worldPos.x, cr.worldPos.x, alpha),
          y: lerpNum(pr.worldPos.y, cr.worldPos.y, alpha),
          z: lerpNum(pr.worldPos.z, cr.worldPos.z, alpha),
        },
        speed: lerpNum(pr.speed as number, cr.speed as number, alpha) as typeof cr.speed,
        lateralVel: asMps(lerpNum(pr.avoidance?.velocity ?? pr.lateralVel, cr.lateralVel, alpha)),
        stridePhase: lerpNum(
          pr.stridePhase as number,
          cr.stridePhase as number,
          alpha,
        ) as typeof cr.stridePhase,
        headingYaw: lerpAngle(
          pr.headingYaw as number,
          cr.headingYaw as number,
          alpha,
        ) as typeof cr.headingYaw,
        leanAngle: lerpNum(
          pr.leanAngle as number,
          cr.leanAngle as number,
          alpha,
        ) as typeof cr.leanAngle,
        bankAngle: lerpNum(
          pr.bankAngle as number,
          cr.bankAngle as number,
          alpha,
        ) as typeof cr.bankAngle,
        slope: lerpNum(pr.slope, cr.slope, alpha),
        forward: lerpNormVec(pr.forward, cr.forward, alpha),
        right: lerpNormVec(pr.right, cr.right, alpha),
        up: lerpNormVec(pr.up, cr.up, alpha),
        groundHeight: lerpNum(
          pr.groundHeight as number,
          cr.groundHeight as number,
          alpha,
        ) as typeof cr.groundHeight,
      };
    }),
  };
}
