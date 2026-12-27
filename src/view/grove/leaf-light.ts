import * as THREE from 'three';
import { createViewRng } from '../toon-utils';
export type Crown = { readonly position: THREE.Vector3; readonly radius: number };

// These uniforms outlive the course, as the same runners can race in both venues.
export const canopyLight = {
  crownBounds: { value: new THREE.Vector4() },
  bearing: { value: new THREE.Vector2() },
  veil: { value: null as THREE.Texture | null },
  windTime: { value: 0 },
};

export const sunBeneathLeaves = /* glsl */ `
  uniform vec4 crownBounds;
  uniform vec2 bearing;
  uniform sampler2D veil;
  uniform float windTime;
  vec2 beneath(vec3 p) {
    vec2 v=p.xz-p.y*bearing;
    vec2 wind=vec2(.068,.027)*sin(v.x*.27+v.y*.38+windTime*1.73);
    return (v-crownBounds.xy+wind)*crownBounds.zw;
  }
  float shelter(vec2 uv) {
    vec2 rel=abs(uv-.5);
    return 1.-smoothstep(.38,.497,max(rel.x,rel.y));
  }
`;

export const leafLight = (canopy: readonly Crown[], dusk: boolean) => {
  if (!canopy.length) return;
  // This is the overhead sky contribution, independent of the low direct sun.
  const slope = new THREE.Vector2(dusk ? -1.34 : 0.66, dusk ? -0.21 : -0.792);
  const pos = (p: THREE.Vector3) => new THREE.Vector2(p.x - p.y * slope.x, p.z - p.y * slope.y);
  const box = new THREE.Box2().setFromPoints(canopy.map((m) => pos(m.position))).expandByScalar(9);
  const roll = createViewRng(887);
  const size = box.getSize(new THREE.Vector2());
  const paper = document.createElement('canvas');
  paper.width = Math.ceil(size.x * 13);
  paper.height = Math.ceil(size.y * 13);
  const ctx = paper.getContext('2d');
  if (!ctx) return;
  ctx.scale(13, 13);
  ctx.translate(-box.min.x, -box.min.y);
  for (const obj of canopy) {
    const p = pos(obj.position);
    const rad = obj.radius;
    for (let k = 0; k < 55; k++) {
      const a = k * 2.4,
        dist = rad * Math.sqrt(roll());
      const h = 0.192 + 0.487 * roll();
      ctx.beginPath();
      ctx.globalAlpha = 0.057 + 0.188 * roll();
      ctx.ellipse(
        p.x + dist * Math.sin(a),
        p.y + dist * Math.cos(a),
        h * 1.44,
        h * 0.667,
        dusk ? 0.206 : -0.863 + 0.367 * roll(),
        0,
        2 * Math.PI,
      );
      ctx.fill();
    }
  }
  const tint = new THREE.CanvasTexture(paper);
  tint.flipY = false;
  tint.anisotropy = 6;
  const bounds = new THREE.Vector4(box.min.x, box.min.y, 13 / paper.width, 13 / paper.height);

  canopyLight.crownBounds.value.copy(bounds);
  canopyLight.bearing.value.copy(slope);
  canopyLight.veil.value = tint;
  return () => {
    if (canopyLight.veil.value === tint) {
      canopyLight.veil.value = null;
      canopyLight.crownBounds.value.set(0, 0, 0, 0);
    }
    tint.dispose();
  };
};
