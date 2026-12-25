import { asBranchId, asMeters, asRadians, asStageId } from '@shared/branded';
import type { StageDefinition } from '@shared/track';

/** Minimal Phase 1 oval stage used for headless physics verification & fallback. */
export const TEST_OVAL_STAGE: StageDefinition = {
  id: asStageId('test-oval'),
  nameKo: '테스트 오벌 트랙',
  nameEn: 'Test Oval Track',
  descriptionKo: '관성 조향·노면 저항·체력 배분 검증용 기본 트랙',
  laps: 1,
  biome: 'test_oval',
  points: [
    { position: { x: 0, y: 0, z: 0 }, width: asMeters(14), bank: asRadians(0) },
    { position: { x: 0, y: 0, z: -120 }, width: asMeters(14), bank: asRadians(0) },
    { position: { x: 40, y: 4, z: -220 }, width: asMeters(13), bank: asRadians(0.12) },
    { position: { x: 130, y: 2, z: -240 }, width: asMeters(13), bank: asRadians(0.14) },
    { position: { x: 200, y: -2, z: -170 }, width: asMeters(13), bank: asRadians(0.08) },
    { position: { x: 210, y: 0, z: -60 }, width: asMeters(14), bank: asRadians(0) },
    { position: { x: 210, y: 0, z: 80 }, width: asMeters(14), bank: asRadians(0) },
    { position: { x: 210, y: 0, z: 180 }, width: asMeters(14), bank: asRadians(0) },
  ],
  surfaces: [
    { startT: 0, endT: 0.4, surface: 'asphalt' },
    { startT: 0.4, endT: 0.62, surface: 'dirt' },
    { startT: 0.62, endT: 0.78, surface: 'shallow_water' },
    { startT: 0.78, endT: 1.0, surface: 'asphalt' },
  ],
  tunnels: [],
  branches: [
    {
      id: asBranchId('inner_dirt_cut'),
      labelKo: '안쪽 자갈 지름길',
      forkT: 0.28,
      mergeT: 0.52,
      isShortcut: true,
      side: 1,
      points: [
        { position: { x: 40, y: 4, z: -220 }, width: asMeters(7.5), bank: asRadians(0.05) },
        { position: { x: 108, y: 1.5, z: -180 }, width: asMeters(7.0), bank: asRadians(0.04) },
        { position: { x: 168, y: -0.5, z: -158 }, width: asMeters(7.5), bank: asRadians(0.02) },
        { position: { x: 200, y: -2, z: -170 }, width: asMeters(8.0), bank: asRadians(0) },
      ],
      surfaces: [
        { startT: 0, endT: 0.55, surface: 'dirt' },
        { startT: 0.55, endT: 1.0, surface: 'turf' },
      ],
    },
  ],
  props: [],
};
