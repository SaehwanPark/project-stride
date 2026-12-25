import * as THREE from 'three';

// UV v runs from 1 at the tie to 0 at the end. Keep the attachment and the top arc rigid.
export const bindPonytail = (root: THREE.Group) => {
  const locks = root.children
    .filter(
      (part): part is THREE.Mesh =>
        part instanceof THREE.Mesh && part.geometry.type === 'BufferGeometry',
    )
    .map(({ geometry }) => {
      const points = geometry.getAttribute('position');
      if (points instanceof THREE.BufferAttribute) points.setUsage(THREE.DynamicDrawUsage);
      const rest = points.clone();
      const uv = geometry.getAttribute('uv');
      const weights = Float32Array.from({ length: points.count }, (_, i) =>
        THREE.MathUtils.smoothstep(1 - uv.getY(i), 0.32, 1),
      );
      return { points, rest, weights };
    });
  return (velocity: number, lift: number, t: number) => {
    const lag = THREE.MathUtils.clamp(velocity * 0.055, -0.115, 0.115);
    for (const { points, rest, weights } of locks) {
      const x = lag + Math.sin(t * 8) * 0.021;
      const y = Math.cos(t * 14) * 0.026 - lift * 0.09;
      for (let i = 0; i < points.count; i++) {
        const w = weights[i]!;
        points.setXY(i, rest.getX(i) + x * w, rest.getY(i) + y * w);
      }
      points.needsUpdate = true;
    }
  };
};
