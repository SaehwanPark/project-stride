import type * as THREE from 'three';
import type { CompiledTrack } from '@sim/track-math';
import { bridge } from './port/bridge';
import { cargo } from './port/cargo';
import { skyline } from './port/district';
import { wheel } from './port/wheel';

export const buildHarbor = (group: THREE.Group, track: CompiledTrack, horizon: THREE.Group) => {
  skyline(horizon);
  bridge(track, group);
  cargo(horizon);
  return wheel(horizon);
};
