import * as THREE from 'three';

export const isolKeys = [
  'BlinkL',
  'BlinkR',
  'CheekL',
  'CheekR',
  'SquintL',
  'SquintR',
  'Grin',
  'Teeth',
] as const;

interface Face {
  Blink: number;
  Set: number;
  Win: number;
  Drain: number;
  Ease: number;
  OpenLips: number;
  MouthDepth: number;
}

// Keep the face state local to the loaded athlete (including a personal best).
// Every channel is derived from the current pose so a cut cannot carry a grin.
export const createIsolExpression = (root: THREE.Group) => {
  const bindings: Array<{ name: (typeof isolKeys)[number]; weights: number[]; index: number }> = [];
  root.traverse((part) => {
    if (!(part instanceof THREE.SkinnedMesh) || !part.morphTargetInfluences) return;
    for (const name of isolKeys) {
      const index = part.morphTargetDictionary?.[name];
      if (index !== undefined) bindings.push({ name, weights: part.morphTargetInfluences, index });
    }
  });
  const { smoothstep, lerp } = THREE.MathUtils;
  return (face: Face, after: number, lid: { value: number }) => {
    const delight = smoothstep(face.Win, 0.07, 0.86);
    const exhale = smoothstep(after, 0.32, 0.92);
    const release = smoothstep(after, 2.04, 2.93);
    const opening = lerp(
      face.OpenLips * (0.68 + 0.1 * face.Drain),
      0.96 + 0.04 * exhale - 0.18 * release,
      delight,
    );
    const lifted = delight * smoothstep(after, 0.45, 1.08);
    // The blink after the line belongs to the gesture, not a global clock.
    const close = smoothstep(after, 1.46, 1.63) * (1 - smoothstep(after, 1.77, 2.01));
    const shut = lerp(face.Blink, close, smoothstep(delight, 0.42, 0.87));
    const left = shut;
    const right = shut * (0.91 + 0.09 * shut);
    const corner = delight * (0.85 + 0.15 * exhale);
    const grin = corner * opening;
    const weight = {
      BlinkL: left,
      BlinkR: right,
      CheekL: lifted,
      CheekR: lifted,
      SquintL: left * lifted,
      SquintR: right * lifted,
      Grin: grin,
      Teeth: grin * smoothstep(opening, 0.25, 0.69),
    };
    for (const { name, weights, index } of bindings) weights[index] = weight[name];
    // Blink is the legacy binocular control kept in Blender for inspection.
    face.Blink = 0;
    lid.value = shut;
    face.Win = corner;
    face.Set *= 1 - delight;
    face.Ease *= 1 - delight;
    face.Drain *= 1 - delight;
    face.OpenLips = opening;
    face.MouthDepth = opening;
  };
};
