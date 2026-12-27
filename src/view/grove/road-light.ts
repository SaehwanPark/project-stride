import type * as THREE from 'three';
import type { CompiledTrack } from '@sim/track-math';
import type { SurfaceType } from '@shared/index';
import { petalLight, mapBlossoms, colorUnderBlossom, type Cluster } from './petal-shadow';
import { staticShade } from '../static-shade';
import { canopyLight, leafLight, sunBeneathLeaves, type Crown } from './leaf-light';

const lighting = /* glsl */ `
  vec2 samplePt=beneath(vista);
  float weight=shelter(samplePt);
  vec2 uvLeaf=clamp(samplePt,vec2(0.),vec2(1.));
  float blocked=texture2D(veil,uvLeaf).a;
  float cover=smoothstep(.218,.764,blocked);
  vec3 sunlit=vec3(1.562,1.385,1.127);
  vec3 indigo=vec3(.458,.641,.86);
  outgoingLight*=mix(vec3(1.),mix(sunlit,indigo,cover),weight);
  // Interpolate occupancy, never depth. The evening sun magnifies each texel.
  vec3 q=(dawn*vec4(vista+vec3(0.,.052,0.),1.)).xyz*.5+.5;
  vec2 wh=vec2(textureSize(frozenShadow,0));
  vec2 center=q.xy*wh-.5;
  ivec2 cell=ivec2(floor(center));
  vec2 phase=fract(center);
  vec2 inv=vec2(.615,.728);
  float part=0.;
  float net=0.;
  for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){
    ivec2 k=ivec2(x,y);
    vec2 radius=(vec2(k)-phase)*inv;
    float fall=max(0.,1.-dot(radius,radius));
    float deposit=fall*fall;
    float blocker=texelFetch(frozenShadow,clamp(cell+k,ivec2(0),ivec2(wh)-1),0).x;
    part+=smoothstep(.000051,.000281,q.z-blocker)*deposit;
    net+=deposit;
  }
  outgoingLight*=mix(vec3(1.),vec3(.442,.621,.789),activeLight*part/max(.01,net));
  float rose=blossomCover(vista);
  outgoingLight*=mix(vec3(1.),vec3(.462,.597,.829),rose*(1.-.84*part/max(.01,net)));
  #include <opaque_fragment>
`;

export const underTrees = (
  track: CompiledTrack,
  crowns: readonly Crown[],
  materials: Record<SurfaceType, THREE.Material>,
  flowers: readonly Cluster[],
) => {
  if (!crowns.length) return;
  const dusk = track.biome === 'sunset_harbor';
  const dropLeaves = leafLight(crowns, dusk);
  const shade = staticShade(track, dusk);
  const dropBlossoms = mapBlossoms(flowers, dusk);
  petalLight.worldToSun.value.copy(shade.uniforms.dawn.value);
  petalLight.occlusion.value = shade.uniforms.frozenShadow.value;
  petalLight.shadeReady.value = 0;
  for (const road of Object.values(materials)) {
    road.customProgramCacheKey = () => 'grove-road';
    road.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, shade.uniforms, canopyLight, petalLight);
      s.vertexShader =
        'varying vec3 vista;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\n vista=(modelMatrix*vec4(transformed,1.)).xyz;',
        );
      s.fragmentShader =
        `
        uniform mat4 dawn;
        uniform sampler2D frozenShadow;
        uniform float activeLight;
        varying vec3 vista;
        ${sunBeneathLeaves}
        ${colorUnderBlossom}
      ` + s.fragmentShader.replace('#include <opaque_fragment>', lighting);
    };
  }
  return {
    finish: shade.finish,
    paint(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
      shade.paint(renderer, scene);
      if (petalLight.occlusion.value === shade.uniforms.frozenShadow.value)
        petalLight.shadeReady.value = shade.uniforms.activeLight.value;
    },
    update(t: number) {
      canopyLight.windTime.value = t;
      petalLight.bloomTime.value = t;
    },
    dispose() {
      dropBlossoms?.();
      if (petalLight.occlusion.value === shade.uniforms.frozenShadow.value) {
        petalLight.occlusion.value = null;
        petalLight.shadeReady.value = 0;
      }
      shade.dispose();
      dropLeaves?.();
    },
  };
};
