import * as THREE from 'three';
import { bayReflection, SEA_LEVEL } from './bay-reflection';

const OCEAN_VERT = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  void main() {
    vec3 p = position;
    p.z+=sin(p.x*.044+p.y*.029+uTime*.494)*.16+cos(p.x*.025-p.y*.043-uTime*.714)*.12;
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const OCEAN_FRAG = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDir;
  varying vec3 vWorldPos;

  uniform sampler2D bay;
  uniform mat4 surfaceView;
  float hash(vec2 a) {
    vec3 x=fract(a.xyx*vec3(.1031,.103,.0973));
    x+=dot(x,x.yzx+33.33);
    return fract((x.x+x.y)*x.z);
  }
  float smoothNoise(vec2 a) {
    vec2 k=floor(a),q=smoothstep(0.,1.,fract(a));
    return mix(mix(hash(k),hash(k+vec2(1.,0.)),q.x),mix(hash(k+vec2(0.,1.)),hash(k+vec2(1.)),q.x),q.y);
  }
  float ripple(vec2 q,float time) {
    float big=smoothNoise(q*.033+time*.077);
    vec2 u=q+big*4.25;
    vec2 a=vec2(u.x*.176+time*.56,u.y*.093+time*.12);
    vec2 b=vec2(u.y*.163-time*.38,u.x*.12-time*.13);
    return smoothNoise(a)*.467+smoothNoise(b*2.08)*.291+
      smoothNoise(a*3.66-3.14*time)*.156+smoothNoise(b*7.91+5.01*time)*.086;
  }
  void main(){
    vec2 p=vWorldPos.xz;
    vec3 eye=cameraPosition-vWorldPos;
    float r=length(eye);
    vec3 view=eye/r;
    float wind=ripple(p,uTime*.673)-.5;
    float swell=ripple(p.yx*.661,-uTime*.365)-.5;
    float near=1.-smoothstep(66.,577.,r);
    vec2 choppy=vec2(wind,swell)*(.379+.343*near);
    vec3 side=normalize(vec3(choppy.x,1.,choppy.y));
    vec3 bounce=reflect(-view,side);
    float tint=pow(1.-clamp(dot(view,side),0.,1.),2.8);
    float along=clamp(dot(normalize(-view.xz),normalize(uSunDir.xz)),0.,1.);
    float cone=clamp(dot(bounce,uSunDir),0.,1.);
    vec4 frame=surfaceView*vec4(p.x,SEA_LEVEL,p.y,1.);
    vec2 uv=.5+.5*frame.xy/frame.w;
    float sway=.414+.586*near;
    float speck=smoothNoise(p.yx*.352-uTime*.771);
    vec2 wobble=choppy*vec2(.054,.246)*sway+vec2(.031,.113)*(speck-.5)*sway;
    vec4 ink=texture2D(bay,uv+wobble*.49)*.442+texture2D(bay,uv-wobble*.65)*.276+
      texture2D(bay,uv+wobble*.867)*.189+texture2D(bay,uv)*.093;
    float shelf=smoothNoise(p*.013+wind*.13)*.56+smoothNoise(p*.027)*.237+.21*(wind+.5);
    #ifdef DUSK
      vec3 sea=mix(vec3(.059,.062,.228),vec3(.272,.088,.269),shelf);
      vec3 sky=mix(vec3(.654,.244,.475),vec3(1.32,.562,.376),pow(along,5.));
      vec3 light=vec3(1.559,.652,.211);
    #else
      vec3 sea=mix(vec3(.013,.135,.457),vec3(.011,.631,.682),smoothstep(.192,.816,shelf));
      vec3 sky=mix(vec3(.306,.602,.946),vec3(.764,1.16,1.35),pow(along,5.));
      vec3 light=vec3(1.239,1.173,.927);
    #endif
    vec3 col=mix(sea,sky,(.084+.641*tint)*(.97-wind*.38));
    float gleam=smoothstep(.232,.294,wind+swell*.394+speck*.104);
    col+=sky*(gleam*.239+.058*max(swell,0.))*near;
    float streak=pow(along,59.)*smoothstep(.379,.988,1.-abs(uSunDir.y-view.y));
    col+=light*(.071*streak+.27*pow(cone,39.)+(gleam*streak+.91*smoothstep(.982,.997,cone))*.83);
    // Recover colour before mixing by coverage to avoid dark edges.
    vec3 shade=ink.rgb/max(.095,ink.a);
    float fade=.29+tint*.49+.23*near;
    col=mix(col,shade*.792+sea*.09,ink.a*fade);
    col+=light*near*.123*pow(gleam,3.)*smoothstep(.43,.65,speck);
    col=mix(col,sky,.855*smoothstep(311.,1056.,r));
    gl_FragColor=vec4(col,1.);
  }
`;

export const createSea = (sunDir: THREE.Vector3, dusk: boolean) => {
  const surface = bayReflection();
  const clock = { value: 0 };
  const material = new THREE.ShaderMaterial({
    vertexShader: OCEAN_VERT,
    fragmentShader: OCEAN_FRAG,
    defines: { SEA_LEVEL, ...(dusk ? { DUSK: 1 } : {}) },
    uniforms: { ...surface.uniform, uTime: clock, uSunDir: { value: sunDir } },
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2600, 116, 116), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = SEA_LEVEL;
  return {
    mesh,
    reflect: surface.draw,
    update(elapsedSec: number) {
      clock.value = elapsedSec;
    },
    dispose: surface.dispose,
  };
};
