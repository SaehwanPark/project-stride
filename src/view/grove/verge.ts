import { MAIN_BRANCH_ID } from '@shared/branded';
import type { TunnelSection } from '@shared/track';
import { sampleTrackAtNormalizedT, type CompiledTrack } from '@sim/track-math';
import type { Point } from '../coast/coast-models';

export const orchardLimits = ({ startT, endT }: TunnelSection) => ({
  from: startT - 0.005,
  to: endT + 0.006,
});

// Level planting beds meet the banked road at its two independently sampled edges.
export const verge = (track: CompiledTrack, t: number, side: number) => {
  const {
    position: p,
    right: r,
    forward: f,
    width,
  } = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, t);
  const top = p.y + r.y * width * 0.5 * side;
  const aim = (d: number, y: number = 0, q: number = 0): Point => [
    p.x + r.x * (d + width * 0.5) * side + f.x * q,
    top + y,
    p.z + r.z * (d + width * 0.5) * side + f.z * q,
  ];
  return { aim, top, width, bank: r.y * width * 0.5 * side, yaw: Math.atan2(-r.z, r.x) };
};

export type Verge = ReturnType<typeof verge>;
