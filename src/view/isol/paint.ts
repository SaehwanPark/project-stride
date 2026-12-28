import * as THREE from 'three';
import { athleteSky } from '../athlete-paint';
import { figureShading, type FigureLight } from '../figure-light';
import { canopyLight, sunBeneathLeaves } from '../grove/leaf-light';
import { colorUnderBlossom, petalLight } from '../grove/petal-shadow';
import { getSharedMToonLighting } from '../mtoon-materials';
import { isRaceShoe } from '../shoes';

const vertexShader = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  #include <morphtarget_pars_vertex>

  varying vec3 pigment;
  varying vec3 facing;
  varying vec3 place;
  varying vec2 surface;
  void main() {
    pigment = color.rgb;
    surface = uv;
    #include <skinbase_vertex>
    #include <beginnormal_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <morphtarget_vertex>
    #include <skinning_vertex>
    vec4 world = modelMatrix * vec4(transformed,1.);
    place = world.xyz;
    facing = mat3(modelMatrix)*objectNormal;
    gl_Position = projectionMatrix*viewMatrix*world;
  }
`;

const fragmentShader = /* glsl */ `
  #include <common>
  varying vec3 pigment;
  varying vec3 facing;
  varying vec3 place;
  varying vec2 surface;
  uniform float tag;
  uniform vec3 sun;
  uniform vec3 rim;
  uniform vec4 sky;
  uniform sampler2D occlusion;
  uniform mat4 worldToSun;
  uniform float shadeReady;
  ${sunBeneathLeaves}
  ${colorUnderBlossom}
  #ifdef FIELD_LIGHT
    ${figureShading}
  #endif

  float shadeAt(vec3 p) {
    vec2 leaf = beneath(p);
    float dapple = shelter(leaf)*textureLod(veil,clamp(leaf,vec2(0.),vec2(1.)),2.8).a;
    float cover = max(.67*dapple,.8*blossomCover(p));
    if(shadeReady>.5) {
      vec3 point = (worldToSun*vec4(p,1.)).xyz*.5+.5;
      if(all(lessThan(abs(point-.5),vec3(.5)))) {
        float depth = texture2D(occlusion,point.xy).r;
        cover = max(cover,smoothstep(.00044,.0022,point.z-depth));
      }
    }
    return cover;
  }

  void main() {
    // Only the reversed shell is one-sided. Thin hair cards, the inside
    // of the hood and the lip rims retain their authored second side.
    bool ink = surface.y<.1;
    if(ink && !gl_FrontFacing) discard;
    vec3 n = normalize(facing)*(gl_FrontFacing?1.:-1.);
    vec3 v = normalize(cameraPosition-place);
    float light = dot(n,sun);
    float band = smoothstep(-.22,.35,light);
    float diffuse = surface.y>.95?.12:surface.x;
    float shade = 0.;
    float reverse = 0.;
    #ifdef FIELD_LIGHT
      shade = overlap(brightSide,toBright,place+.0036*n);
      reverse = overlap(coolSide,toCool,place+.0036*n);
    #endif
    vec3 base = pigment;
    float dark = shadeAt(place);
    vec3 reflected = mix(vec3(.88,.945,1.06),vec3(1.12,.91,.8),sky.w);
    vec3 rimColour = mix(vec3(.75,.91,1.),vec3(1.,.8,.51),sky.w);
    float edge = pow(max(0.,1.-abs(dot(n,v))),3.2);
    float glint = smoothstep(.08,.72,dot(n,rim))*edge*(1.-shade);
    vec3 rgb;
    #ifdef DRAWING
      // Sclera shading, iris glints, lip corners and teeth are drawn
      // directly on moving geometry. No extra AO under the nose.
      rgb = base*mix(vec3(1.11),reflected,.11*dark);
    #elif defined(PORTRAIT)
      // Split normals carry the broad cheek turn through a wink.
      float glow = .56+.24*band+.2*max(0.,light);
      rgb = base*(1.024+diffuse*glow);
      rgb *= mix(vec3(1.),vec3(.933,.848,.90),.47*shade+.53*dark);
      rgb += .011*glint*rimColour;
    #else
      float glow = (.34+.42*band+.24*max(0.,light))*(1.-.53*shade);
      vec3 cool = mix(vec3(.70,.77,.9),vec3(.82,.7,.79),sky.w);
      float folded = (.4*shade+.15*reverse+.45*dark);
      rgb = base*(1.07+diffuse*glow)*mix(vec3(1.),cool,folded);
      rgb += base*(reflected-1.)*(.21*sky.x+.17*sky.y+.28*sky.w);
      #ifdef HAIR
        // Light the painted bands where the individual locks turn skyward.
        // The dark notches inside the ponytail must survive the course grade.
        float stroke = smoothstep(.021,.094,base.g);
        float arc = smoothstep(.16,.61,n.y)*smoothstep(.06,.49,dot(n,v));
        rgb += vec3(.034,.047,.088)*arc*stroke*(1.-.73*shade-.18*dark);
        rgb += rimColour*(.032+.064*sky.z)*glint;
      #else
        rgb += rimColour*(.016+.042*sky.z)*glint;
      #endif
    #endif
    // The course grade boosts both contrast and saturation. Recover
    // reflected skylight in the indigo lows and keep the cyan weave,
    // silk and pale outsole from clipping to primary colours.
    float paper = dot(rgb,vec3(.213,.715,.072));
    float pool = 1.-smoothstep(.15,.68,paper);
    #ifdef DRAWING
      rgb = mix(rgb,vec3(paper),.129)+vec3(.0048,.0036,.004)*pool;
    #elif defined(PORTRAIT)
      rgb = mix(rgb,vec3(paper),.068)*vec3(1.032,.997,.982);
    #elif defined(HAIR)
      rgb = mix(rgb,vec3(paper),.135);
      rgb += vec3(.017,.019,.025)*pool*(1.-.46*shade);
    #else
      rgb = mix(rgb,vec3(paper),.164);
      rgb += vec3(.009,.011,.014)*pool*(1.-.42*shade);
    #endif
    if(ink) rgb=base*(1.03-.16*dark)+vec3(.006,.005,.009);
    #ifdef PERSONAL_BEST
      gl_FragColor=vec4(rgb,.35);
    #else
      gl_FragColor=vec4(rgb,tag);
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function paint(name: string, light?: FigureLight) {
  const { sunDir, rimDir } = getSharedMToonLighting();
  const detail = name === 'Gaze' || name === 'Expression';
  const head = name === 'Portrait' || name === 'Profile';
  const hair = name === 'Indigo';
  const shoe = isRaceShoe(name);
  const tag = detail || shoe ? 0 : head || name === 'Athlete' ? 1 : hair ? 2 : 3;
  return new THREE.ShaderMaterial({
    name,
    vertexColors: true,
    side: THREE.DoubleSide,
    stencilWrite: true,
    stencilRef: 1,
    stencilZPass: THREE.ReplaceStencilOp,
    defines: {
      ...(shoe ? { SHOE: 1 } : {}),
      ...(hair ? { HAIR: 1 } : {}),
      ...(head ? { PORTRAIT: 1 } : {}),
      ...(detail ? { DRAWING: 1 } : {}),
      ...(light && !detail ? { FIELD_LIGHT: 1 } : {}),
    },
    uniforms: {
      sun: sunDir,
      rim: rimDir,
      tag: { value: tag / 64 },
      sky: { value: athleteSky },
      ...canopyLight,
      ...petalLight,
      ...light?.uniforms,
    },
    vertexShader,
    fragmentShader,
  });
}
