import * as THREE from 'three';
import { createViewRng } from '../toon-utils';
export type Cluster = { readonly p: THREE.Vector3; readonly w: number; readonly h: number };
// Athletes persist through course changes. Bind the new light maps in place.
export const petalLight = {
  blossomMap: { value: null as THREE.Texture | null },
  flowerSpace: { value: new THREE.Matrix3() },
  petalBounds: { value: new THREE.Vector4() },
  bloomTime: { value: 0 },
  occlusion: { value: null as THREE.Texture | null },
  worldToSun: { value: new THREE.Matrix4() },
  shadeReady: { value: 0 },
};
export const colorUnderBlossom = /*glsl*/ `
  uniform sampler2D blossomMap;
  uniform mat3 flowerSpace;
  uniform vec4 petalBounds;
  uniform float bloomTime;
  float blossomCover(vec3 p){
    vec2 uv=(flowerSpace*p).xy;
    vec2 gust=vec2(.074,.046)*sin(dot(uv,vec2(.196,.328))+bloomTime*1.78);
    vec2 point=(uv-petalBounds.xy+gust)*petalBounds.zw;
    if(any(greaterThanEqual(abs(point-.5),vec2(.5))))return 0.;
    return smoothstep(.128,.892,textureLod(blossomMap,point,.567).a);
  }
`;
export const mapBlossoms = (flowers: readonly Cluster[], dusk: boolean) => {
  if (!flowers.length) return;
  // Orthographic shadow coordinates in metres. Vertical reach spreads along
  // the second axis under a low sun. Keep the atlas local to the shoreline.
  const normal = new THREE.Vector3(
    dusk ? -1 : 0.48,
    dusk ? 0.19 : 0.68,
    dusk ? -0.1 : -0.55,
  ).normalize();
  const tangent = new THREE.Vector3(normal.z, 0, -normal.x).normalize();
  const up = new THREE.Vector3().crossVectors(normal, tangent);
  petalLight.flowerSpace.value.set(...tangent.toArray(), ...up.toArray(), ...normal.toArray());
  const project = (v: THREE.Vector3) => new THREE.Vector2(v.dot(tangent), v.dot(up));
  const box = new THREE.Box2().setFromPoints(flowers.map(({ p }) => project(p))).expandByScalar(5);
  const span = box.getSize(new THREE.Vector2());
  const k = Math.min(17, 3072 / Math.max(span.x, span.y));
  const g = document.createElement('canvas');
  g.width = Math.ceil(span.x * k);
  g.height = Math.ceil(span.y * k);
  const ctx = g.getContext('2d');
  if (!ctx) return;
  ctx.scale(k, k);
  ctx.translate(-box.min.x, -box.min.y);
  const roll = createViewRng(9924);
  // Each cluster attenuates the light through overlapping sprays of petals.
  for (const { p, w, h } of flowers) {
    const c = project(p);
    const width = w * 1.129;
    const height = Math.hypot(up.y * h, normal.y * w);
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate((roll() - 0.5) * 0.369);
    ctx.scale(width, height);
    for (let a = 0; a < 14; a++) {
      const shift = 2.399 * a;
      const d = 0.957 * Math.sqrt((a + 0.5) / 14);
      const x = d * Math.sin(shift),
        y = d * Math.cos(shift);
      const size = 0.195 + roll() * 0.277;
      const dye = ctx.createRadialGradient(x, y, 0.025, x, y, size * 1.27);
      dye.addColorStop(0, 'rgba(0,0,0,.89)');
      dye.addColorStop(0.57, 'rgba(0,0,0,.61)');
      dye.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = dye;
      ctx.fillRect(x - 0.619, y - 0.619, 1.238, 1.238);
      ctx.fillStyle = 'rgba(0,0,0,.41)';
      for (let j = 0; j < 9; j++) {
        const incline = 6.28 * roll();
        ctx.beginPath();
        ctx.ellipse(
          x + size * Math.cos(incline),
          y + size * Math.sin(incline),
          0.043 + 0.125 * roll(),
          0.081,
          incline,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }
    ctx.restore();
  }
  const image = new THREE.CanvasTexture(g);
  image.flipY = false;
  petalLight.petalBounds.value.set(box.min.x, box.min.y, k / g.width, k / g.height);
  petalLight.blossomMap.value = image;
  return () => {
    if (petalLight.blossomMap.value === image) {
      petalLight.blossomMap.value = null;
      petalLight.petalBounds.value.setScalar(0);
    }
    image.dispose();
  };
};
