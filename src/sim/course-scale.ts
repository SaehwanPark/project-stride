// Longitudinal metres on the fixed stage per official race metre. Applied
// once to the spline at scene construction, never to the texture or camera.
// The lateral axis, skeletal lengths and shoe dimensions stay in body metres.
export const COURSE_SCALE = 0.5;

// The identifier versions the geometry, race rules and mode together. Old
// tapes without an edition always remain on the original competition clock.
export const METRE_RACE_ID = 'coastal-shrine-m1-pack-v1';

export const tour = Object.freeze({
  kind: 'tour',
  scale: COURSE_SCALE,
  equipmentSpeed: 1,
  turnSpeed: 7.8,
  draftReach: 14,
  effortSpeed: 24,
  deceleration: 7.5,
} as const);

const metre = Object.freeze({
  kind: 'metre',
  scale: 1,
  equipmentSpeed: 0.435,
  turnSpeed: 3.6,
  draftReach: 6.4,
  effortSpeed: 10.5,
  deceleration: 4.1,
} as const);

export type RaceMetric = typeof tour | typeof metre;

export const raceMetric = (stageId: string): RaceMetric =>
  stageId === METRE_RACE_ID ? metre : tour;
