import type { CompiledTrack } from '@sim/track-math';
import type { Deck } from '@sim/junctions';
import * as THREE from 'three';
import { FORK_FRACTION } from '@sim/tread';

/** Paint the indexed road itself. Measure metres at the actual cross sections,
 * independent of texture tiling or the length of a nearby shortcut. */
export function signCoordinates(geometry: THREE.BufferGeometry, track: CompiledTrack, deck: Deck) {
  const data = new Float32Array(deck.stations.length * 4);
  if (!deck.branch && track.branchList.length)
    deck.stations.forEach((s, i) => {
      const b = track.branchList.find((br) => s >= br.forkS - 54 && s < br.forkS + 13);
      if (b) data.set([b.forkS - s, b.side, b.forkS - s, b.side], i * 4);
    });
  geometry.setAttribute('junction', new THREE.BufferAttribute(data, 2));
}

const pigment = /*glsl*/ `
 float lateral = (.5 + (vMapUv.x-.5)*sign(vJunction.y)) - ${0.5 + FORK_FRACTION};
 float left = vJunction.x;
 float aa=clamp(fwidth(lateral),.001,.02);
 float depthAA=clamp(fwidth(left),.04,.55);
 if (abs(vJunction.y)>.998 && left>=0. && left<42. && lateral>-.016 && lateral<.279) {
   float wash=1.-smoothstep(29.,42.,left);
   float width=abs(lateral-.133);
   float filmWidth=1.-smoothstep(.127-aa,.127+aa,width);
   float amber=wash*filmWidth*.142;
   float cut=abs(mod(left+3.5,7.6)-4.41-width*13.);
   float point=(1.-smoothstep(.45-depthAA,.45+depthAA,cut))*(1.-smoothstep(.079-aa,.079+aa,width));
   float outline=(1.-smoothstep(.614-depthAA,.614+depthAA,cut))*(1.-smoothstep(.09-aa,.09+aa,width));
   float line=(1.-smoothstep(.01-aa,.01+aa,abs(lateral)))*(1.-smoothstep(4.48,4.79,mod(left,5.92)));
   vec3 honey=vec3(1.409,.531,.041);
   vec3 lit=vec3(1.931,1.234,.412);
   diffuseColor.rgb=mix(diffuseColor.rgb,honey,amber);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.037,.083,.111),outline*.673*wash);
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(honey,lit,.56*(1.-smoothstep(.08,.51,cut))),point*wash);
   diffuseColor.rgb=mix(diffuseColor.rgb,lit,line*wash);
 }
`;
export function applyDirection(materials: THREE.Material[]) {
  for (const m of materials) {
    const first = m.onBeforeCompile;
    const prior = m.customProgramCacheKey();
    m.customProgramCacheKey = () => prior + '-fork';
    m.onBeforeCompile = (s, r) => {
      first.call(m, s, r);
      s.vertexShader =
        'attribute vec2 junction; varying vec2 vJunction;\n' +
        s.vertexShader.replace(
          '#include <uv_vertex>',
          '#include <uv_vertex>\n vJunction=junction;',
        );
      s.fragmentShader =
        'varying vec2 vJunction;\n' +
        s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + pigment);
    };
  }
}
