import { MathUtils } from 'three';

const { smoothstep, radToDeg } = MathUtils;

// The two sight lines bound a single frame. Bisect their angles instead of
// aiming at the midpoint in metres: the near shoulder needs more of the frame.
function reaction(across: number, along: number, aspect: number) {
  const lane = Math.min(0, across) - 0.98;
  const back = 2.48;
  const z = along / 2;
  const home = Math.atan2(-lane, back + z);
  const away = Math.atan2(across - lane, back - z);
  const spread = Math.abs(away - home);
  // Stay broadside if the view down the lanes would lose one of the faces.
  if (spread < 0.2 || Math.abs(z) > 1.25) return;
  const side = -back * Math.tan((home + away) / 2);
  const near = Math.min(Math.hypot(lane, back + z), Math.hypot(across - lane, back - z));
  const aperture = Math.max(0.62 / near, (Math.tan(spread / 2) + 0.68 / near) / aspect);
  return {
    x: lane - side,
    y: 1.22,
    z: z + 0.24,
    side,
    back,
    eye: -0.12,
    fov: radToDeg(2 * Math.atan(aperture)),
  };
}

// Stay on the player's left through the approach, glance and breakaway.
// The side views share the course normal, so lateral drift alone cannot
// put either lane ahead. All timing is relative to the existing shot.
export function frameCrossing(
  across: number,
  along: number,
  aspect: number,
  age: number,
  reduced: boolean,
) {
  const glance = 0.31;
  const broadside = 0.78;
  if (!reduced && age >= glance && age < broadside) {
    const pair = reaction(across, along, aspect);
    if (pair) return pair;
  }
  const width = Math.abs(across);
  const breakaway = smoothstep(age, glance, broadside);
  const release = smoothstep(age, 0.87, 1.37);
  const clearance = 0.52 * (1 - smoothstep(Math.abs(along), 0.08, 0.4));
  const lift = reduced ? 0.45 : Math.max(clearance, 0.24 + breakaway * (0.48 - 0.26 * release));
  const elevation = Math.atan2(lift, Math.max(0.5, width));
  const range = 12;
  const height = 1.83 * Math.cos(elevation) + (width + 0.41) * Math.sin(elevation);
  const span = Math.max(height / 0.82, (2.4 + Math.abs(along)) / (0.86 * aspect));
  return {
    x: across / 2,
    y: 0.7,
    z: along / 2,
    side: -range * Math.cos(elevation),
    back: 0,
    eye: range * Math.sin(elevation),
    fov: radToDeg(2 * Math.atan(span / (2 * range))),
  };
}
