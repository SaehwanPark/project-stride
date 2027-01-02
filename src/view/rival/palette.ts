import * as THREE from 'three';
import { athleteSky } from '../athlete-paint';
import { figureShading, type FigureLight } from '../figure-light';
import { canopyLight, sunBeneathLeaves } from '../grove/leaf-light';
import { colorUnderBlossom, petalLight } from '../grove/petal-shadow';
import { getSharedMToonLighting } from '../mtoon-materials';

const vertexShader = /*glsl*/ `
#include <common>
#include <skinning_pars_vertex>
#include <morphtarget_pars_vertex>
attribute vec4 _shade;
varying vec3 lit, shadowInk, world, outward;
varying float lightFloor;
#ifdef PRINTED
  varying vec2 printUV;
#endif
#ifdef SHEER
  varying float coverage;
#endif
void main() {
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  lit=color.rgb;
  #ifdef SHEER
    coverage=color.a;
  #endif
  shadowInk=_shade.rgb;
  lightFloor=uv.x;
  #ifdef PRINTED
    printUV=uv;
  #endif
  outward=mat3(modelMatrix)*objectNormal;
  vec4 p=modelMatrix*vec4(transformed,1.);
  world=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`;

const fragmentShader = /*glsl*/ `
#include <common>
varying vec3 lit, shadowInk, world, outward;
varying float lightFloor;
#ifdef PRINTED
  varying vec2 printUV;
  uniform sampler2D atlas;
#endif
#ifdef SHEER
  varying float coverage;
#endif
uniform float tag;
uniform vec3 sun;
uniform vec3 rim;
uniform vec4 sky;
uniform sampler2D occlusion;
uniform mat4 worldToSun;
uniform float shadeReady;
${sunBeneathLeaves}
${colorUnderBlossom}
#ifdef BOUNCE
  ${figureShading}
#endif
float tree() {
  vec2 uv=beneath(world);
  float cover=max(.62*shelter(uv)*textureLod(veil,uv,2.8).a,.76*blossomCover(world));
  if(shadeReady>.5) {
    vec3 p=(worldToSun*vec4(world,1.)).xyz*.5+.5;
    if(all(lessThan(abs(p-.5),vec3(.5)))) {
      cover=max(cover,smoothstep(.00044,.0022,p.z-texture2D(occlusion,p.xy).r));
    }
  }
  return cover;
}
void main(){
  vec3 n=normalize(outward);
  float direction=dot(n,sun);
  float cover=tree();
  vec3 ink;
  #ifdef LINEWORK
    ink=mix(shadowInk,lit,.94)*(1.-.075*cover);
  #elif defined(FACE)
    // Interpolate the authored mask with the skin. No AO pass across the mouth.
    float band=mix(smoothstep(0.,.46,direction),1.,lightFloor);
    ink=mix(shadowInk,lit,band)*(1.-cover*.087);
  #else
    float shade=0.;
    #ifdef BOUNCE
      shade=overlap(brightSide,toBright,world+.0038*n);
    #endif
    float band=smoothstep(-.145,.205,direction);
    ink=mix(shadowInk,lit,mix(.13,.98,band)*(1.-.53*shade-.21*cover));
    float fresnel=pow(1.-abs(dot(n,normalize(cameraPosition-world))),3.);
    float glint=fresnel*smoothstep(.05,.77,dot(n,rim))*(1.-shade);
    vec3 reflected=mix(vec3(.86,.95,1.1),vec3(1.09,.86,.77),sky.w);
    ink*=mix(vec3(1.),reflected,.26*cover+.17*shade+.14*sky.w);
    #ifdef HAIR
      ink+=.046*glint*reflected+vec3(.005,.003,.005);
    #else
      ink+=.018*glint*reflected;
    #endif
  #endif
  #ifdef PRINTED
    ink*=texture2D(atlas,printUV).rgb;
  #endif
  float gray=dot(ink,vec3(.2126,.7152,.0722));
  gl_FragColor=vec4(mix(ink,vec3(gray),.09)+.0035*(1.-smoothstep(.02,.17,gray)),tag);
  #ifdef SHEER
    gl_FragColor.a=coverage;
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export type PaintKind = 'face' | 'detail' | 'hair' | 'cloth' | 'skin' | 'shoe' | 'sheer';
const tags = { face: 1, detail: 0, hair: 2, cloth: 3, skin: 1, shoe: 0, sheer: 0 };
export function palette(name: string, kind: PaintKind, light?: FigureLight, atlas?: THREE.Texture) {
  const { sunDir, rimDir } = getSharedMToonLighting();
  const sheer = kind === 'sheer';
  return new THREE.ShaderMaterial({
    name,
    vertexColors: true,
    side: THREE.FrontSide,
    // The destination alpha identifies the opaque surface below the cloth
    // for the outline pass. Fabric coverage only blends the painted RGB.
    transparent: sheer,
    depthWrite: !sheer,
    ...(sheer
      ? {
          blending: THREE.CustomBlending,
          blendSrc: THREE.SrcAlphaFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          blendSrcAlpha: THREE.ZeroFactor,
          blendDstAlpha: THREE.OneFactor,
        }
      : {}),
    stencilWrite: !sheer,
    stencilRef: 1,
    stencilZPass: THREE.ReplaceStencilOp,
    defines: {
      ...(sheer ? { SHEER: 1 } : {}),
      ...(atlas ? { PRINTED: 1 } : {}),
      ...(kind === 'face' ? { FACE: 1 } : {}),
      ...(kind === 'detail' ? { LINEWORK: 1 } : {}),
      ...(kind === 'hair' ? { HAIR: 1 } : {}),
      ...(light ? { BOUNCE: 1 } : {}),
    },
    uniforms: {
      ...(atlas ? { atlas: { value: atlas } } : {}),
      sun: sunDir,
      rim: rimDir,
      tag: { value: tags[kind] / 64 },
      sky: { value: athleteSky },
      ...canopyLight,
      ...petalLight,
      ...light?.uniforms,
    },
    vertexShader,
    fragmentShader,
  });
}
