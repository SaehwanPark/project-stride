import * as THREE from 'three';
import { getSharedMToonLighting } from './mtoon-materials';
import { isRaceShoe } from './shoes';
import { canopyLight, sunBeneathLeaves } from './grove/leaf-light';
import { palette } from './athlete-light';

// Shadow density, open coast, low sun and harbor tint for this frame.
export const athleteSky = new THREE.Vector4();

const vertexShader = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  #include <morphtarget_pars_vertex>
  #include <color_pars_vertex>
  varying vec2 vUv;
  varying vec3 vLocal;
  varying vec3 vNormalWorld;
  varying vec3 vWorld;
  varying vec3 vKey;
  uniform vec3 sun;
  uniform vec2 gaze;
  uniform float crownOffset;
  void main() {
    vUv = uv;
    vLocal = position;
    vLocal.y -= crownOffset;
    #include <color_vertex>
    #include <skinbase_vertex>
    #include <beginnormal_vertex>
    #include <morphnormal_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #ifdef IRIS
      // Eyelids change the aperture, never the size of the iris. The printed
      // sclera covers 10 by 4.83 cm in head space, in flipped glTF UVs.
      vUv += (transformed.xy - position.xy) / vec2(.10, -.0483) + gaze;
    #endif
    #include <skinning_vertex>
    vec4 world = modelMatrix * vec4(transformed, 1.);
    vWorld = world.xyz;
    vNormalWorld = normalize(mat3(modelMatrix) * objectNormal);
    vKey = sun * mat3(modelMatrix) * mat3(skinMatrix);
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  #include <common>
  #include <color_pars_fragment>
  varying vec2 vUv;
  varying vec3 vLocal;
  varying vec3 vNormalWorld;
  varying vec3 vWorld;
  varying vec3 vKey;
  uniform vec3 sun;
  uniform vec3 rim;
  uniform vec3 pigment;
  uniform vec4 sky;
  ${sunBeneathLeaves}
  uniform float lid;
  uniform sampler2D atlas;
  void main() {
    vec3 base = pigment;
    #ifdef USE_COLOR
      base *= vColor.rgb;
    #endif
    #ifdef PRINT
      base *= texture2D(atlas, vUv).rgb;
    #endif
    #ifdef IRIS
      base = mix(base, vec3(.011,.005,.018), smoothstep(.934,.992,lid));
    #endif
    vec3 n = normalize(vNormalWorld);
    vec3 view = normalize(cameraPosition - vWorld);
    ${palette}
    #ifndef DETAIL
    vec2 st=beneath(vWorld);
    float place=shelter(st);
    float occluded=textureLod(veil,clamp(st,vec2(0.),vec2(1.)),2.88).a;
    float entry=1.-smoothstep(.218,.764,occluded);
    #ifdef FACE
       float dyed=.276;
    #else
       float dyed=.756;
    #endif
    vec3 tintLeaf=mix(vec3(.762,.866,.99),vec3(1.249,1.162,1.062),entry);
    shade=mix(shade,shade*tintLeaf+entry*vec3(.032,.017,.007)*north,place*dyed);
    #endif
    // Opaque pass. Alpha marks the silhouette for postfx-pass.
    gl_FragColor = vec4(shade, 0.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const paintAthlete = (
  source: THREE.MeshStandardMaterial,
  crownOffset: number,
): THREE.ShaderMaterial => {
  const { sunDir, rimDir } = getSharedMToonLighting();
  const name = source.name;
  const channel =
    name.startsWith('Ink') || name === 'Eyes'
      ? 'DETAIL'
      : name === 'Complexion'
        ? 'FACE'
        : name === 'Skin' || name === 'Auricle'
          ? 'SKIN'
          : name === 'Fringe'
            ? 'HAIR'
            : isRaceShoe(name)
              ? 'SHOE'
              : 'GEAR';
  return new THREE.ShaderMaterial({
    name,
    stencilWrite: true,
    stencilRef: 1,
    stencilZPass: THREE.ReplaceStencilOp,
    vertexColors:
      ['Complexion', 'Skin', 'Auricle', 'Fringe', 'Ink', 'Sunray'].includes(name) ||
      channel === 'SHOE',
    defines: {
      [channel]: 1,
      ...(name === 'Eyes' ? { IRIS: 1 } : {}),
      ...(source.map ? { PRINT: 1 } : {}),
    },
    uniforms: {
      sun: sunDir,
      crownOffset: { value: crownOffset },
      gaze: { value: new THREE.Vector2() },
      lid: { value: 0 },
      rim: rimDir,
      ...canopyLight,
      sky: { value: athleteSky },
      pigment: { value: source.color.clone() },
      atlas: { value: source.map },
    },
    vertexShader,
    fragmentShader,
  });
};
