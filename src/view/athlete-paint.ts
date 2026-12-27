import * as THREE from 'three';
import { getSharedMToonLighting } from './mtoon-materials';
import { isRaceShoe } from './shoes';
import { canopyLight, sunBeneathLeaves } from './grove/leaf-light';
import { petalLight, colorUnderBlossom } from './grove/petal-shadow';
import type { AthleteModel } from './athlete-cue';
import { swatches } from './athlete-colors';
import { palette } from './athlete-light';
import { figureShading, figureTint, type FigureLight } from './figure-light';

// Shadow density, open coast, low sun and harbor tint for this frame.
export const athleteSky = new THREE.Vector4();

const vertexShader = /* glsl */ `
  #include <common>
  #include <skinning_pars_vertex>
  #include <morphtarget_pars_vertex>
  #include <color_pars_vertex>
  varying vec2 vUv;
  #ifdef IRIS
    varying float aperture;
  #endif
  varying vec3 vLocal;
  varying vec3 vNormalWorld;
  varying vec3 vWorld;
  varying vec3 vKey;
  uniform vec3 sun;
  uniform vec2 gaze;
  uniform float crownOffset;
  void main() {
    vUv = uv;
    #ifdef HAIR
      // Every lock closes its last ring segment at u = 0. Interpolate
      // directions across this seam instead of wrapping through every strand.
      vUv = vec2(cos(uv.x*6.2831853), sin(uv.x*6.2831853));
    #endif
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
      aperture = uv.y;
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
  #ifdef IRIS
    varying float aperture;
  #endif
  varying vec3 vLocal;
  varying vec3 vNormalWorld;
  varying vec3 vWorld;
  varying vec3 vKey;
  uniform vec3 sun;
  uniform vec3 rim;
  uniform vec3 pigment;
  uniform vec3 cloth;
  uniform vec3 binding;
  uniform vec3 clasp;
  uniform float cheeks;
  uniform float nape;
  uniform float piping;
  uniform vec4 sky;
  ${sunBeneathLeaves}
  ${colorUnderBlossom}
  uniform sampler2D occlusion;
  uniform mat4 worldToSun;
  uniform float shadeReady;
  // A sunlit hand reaches into the shade before the torso does. Let a
  // narrow penumbra cross the skin without losing the drawn eye line.
  float furnitureCover(vec3 pos){
    if(shadeReady<.5)return 0.;
    vec3 f=(worldToSun*vec4(pos,1.)).xyz*.5+.5;
    if(any(greaterThan(abs(f-.5),vec3(.5))))return 0.;
    vec2 texels=vec2(textureSize(occlusion,0));
    float k=0.;
    for(int j=-2;j<=2;j++)for(int x=-2;x<=2;x++){
      vec2 at=vec2(x,j)+floor(f.xy*texels);
      float a=texture2D(occlusion,(at+.5)/texels).r;
      vec2 d=at+.5-f.xy*texels;
      k+=max(0.,1.-dot(d,d)*.144)*smoothstep(.0002,.00154,f.z-a);
    }
    return smoothstep(0.,10.8,k);
  }
  #ifdef HAIR
    // A taper in metres, anchored to the undeformed head.
    float gouache(vec2 p,vec2 start,vec2 delta,float width){
      vec2 d=p-start;
      float t=dot(d,delta)/dot(delta,delta)+.5;
      vec2 axis=normalize(delta);
      float lateral=abs(dot(d,vec2(axis.y,-axis.x)));
      float radius=width*clamp(min(t*2.3,1.49-t*1.49),0.,1.);
      float slope=clamp(fwidth(lateral)*.49,.00048,.021);
      float cover=smoothstep(.0,.16,t)*(1.-smoothstep(.81,1.,t));
      return (1.-smoothstep(radius-slope,radius+slope,lateral))*cover;
    }
  #endif
  #ifdef FORM_LIGHT
    ${figureShading}
  #endif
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
      // Keep the shadow on the upper lid as the pupil looks sideways.
      // The lower reflection lives on the iris and closes with the aperture.
      float openEye=1.-smoothstep(.48,.93,lid);
      float penumbra=max(.052,fwidth(aperture));
      float brim=smoothstep(.31-penumbra,.36+penumbra,aperture);
      base*=mix(vec3(.681,.644,.828),vec3(1.),brim);
      vec2 ring=(vUv-vec2(.5,.5))*vec2(6.2,2.58);
      float arc=(1.-smoothstep(.64,1.,length(ring)))*smoothstep(.08,.46,ring.y);
      base+=arc*openEye*(.15*base+.036*clasp);
      base=mix(vec3(.011,.005,.018),base,smoothstep(.013,.46,openEye));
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
    #elif defined(SKIN)
       float dyed=.51;
    #else
       float dyed=.756;
    #endif
    vec3 tintLeaf=mix(vec3(.762,.866,.99),vec3(1.249,1.162,1.062),entry);
    shade=mix(shade,shade*tintLeaf+entry*vec3(.032,.017,.007)*north,place*dyed);
    float passthrough=blossomCover(vWorld);
    float weight=max(.815*passthrough,furnitureCover(vWorld));
    float upper=smoothstep(.19,1.63,vLocal.y);
    vec3 bounce=mix(vec3(1.25,.66,.374),ambience,.535*upper);
    #ifdef SKIN
      vec3 diffuseTint=vec3(.704,.711,.847);
      shade=mix(shade,shade*diffuseTint+.086*base*bounce+.027*glimmer*silhouette,.58*weight);
    #else
      vec3 diffuseTint=vec3(.481,.543,.621);
      shade=mix(shade,shade*diffuseTint+.118*base*bounce+.03*glimmer*silhouette,dyed*weight);
    #endif
    #endif
    #ifdef FORM_LIGHT
    ${figureTint}
    #endif
    // Material codes stay inside the fully focused band of postfx-pass.
    // The separate personal best shoe retains its own mask.
    #ifdef PERSONAL_BEST
    gl_FragColor = vec4(shade, .35);
    #else
      #if defined(FACE) || defined(SKIN)
        gl_FragColor = vec4(shade, .015625);
      #elif defined(HAIR)
        gl_FragColor = vec4(shade, .03125);
      #elif defined(GEAR)
        gl_FragColor = vec4(shade, .046875);
      #else
        gl_FragColor = vec4(shade, 0.);
      #endif
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const paintAthlete = (
  source: THREE.MeshStandardMaterial,
  crownOffset: number,
  model: AthleteModel,
  light?: FigureLight,
): THREE.ShaderMaterial => {
  const { sunDir, rimDir } = getSharedMToonLighting();
  const name = source.name;
  const swatch = swatches[model];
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
      [
        'Complexion',
        'Skin',
        'Auricle',
        'Fringe',
        'Ink',
        'InkPalate',
        'Sunray',
        'Yoke',
        'Bolero',
        'Hood',
        'Belt',
        'Satchel',
        'TempoWings',
        'Flaps',
      ].includes(name) || channel === 'SHOE',
    defines: {
      [channel]: 1,
      ...(model === 'Iseol' && channel === 'HAIR' ? { ISOL_HAIR: 1 } : {}),
      ...(model === 'Iseol' && channel === 'FACE' ? { ISOL_FACE: 1 } : {}),
      ...(light && channel !== 'DETAIL' ? { FORM_LIGHT: 1 } : {}),
      ...(name === 'Eyes' ? { IRIS: 1 } : {}),
      ...(name === 'Flaps' ? { VENT: 1 } : {}),
      ...(model === 'Iseol' && name === 'tempo_hybrid' ? { ISOL_TEMPO: 1 } : {}),
      ...(source.map ? { PRINT: 1 } : {}),
    },
    uniforms: {
      sun: sunDir,
      crownOffset: { value: crownOffset },
      gaze: { value: new THREE.Vector2() },
      lid: { value: 0 },
      rim: rimDir,
      ...canopyLight,
      ...light?.uniforms,
      ...petalLight,
      sky: { value: athleteSky },
      cloth: { value: new THREE.Color(swatch.cloth) },
      binding: { value: new THREE.Color(swatch.binding) },
      clasp: { value: new THREE.Color(swatch.clasp) },
      cheeks: { value: swatch.cheeks },
      nape: { value: swatch.nape },
      piping: { value: swatch.piping },
      pigment: { value: source.color.clone() },
      atlas: { value: source.map },
    },
    vertexShader,
    fragmentShader,
  });
};
