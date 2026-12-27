import { WATER_LAYER } from './water-reflection';
import * as THREE from 'three';

const SKY_VERT = /* glsl */ `
  varying vec3 vWorldDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldDir = normalize(position);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = /* glsl */ `
  varying vec3 vWorldDir;
  uniform vec3 uSunDir;
  uniform sampler2D matte;
  uniform float phase;
  const float TAU=6.283185307;
  // Let the azimuth repeat without asking for the coarsest mip at the 1-to-0 seam.
  vec3 clouds(vec2 uv) {
    vec2 a=dFdx(uv),b=dFdy(uv);
    a.x-=round(a.x);
    b.x-=round(b.x);
    return textureGrad(matte,uv,a,b).rgb;
  }

  void main() {
    vec3 ray=normalize(vWorldDir);
    float s=clamp(dot(ray,uSunDir),0.,1.);
    float u=.5+atan(ray.z,ray.x)/TAU;
    float h=clamp(ray.y,0.,1.);
    float e=ray.y/max(.3,length(ray.xz));
    float line=1.-smoothstep(.0,.119,h);
    float glow=pow(s,8.);
    float glare=pow(s,74.);
    #ifdef DUSK
      vec3 near=mix(vec3(1.121,.287,.24),vec3(1.85,.825,.314),glow);
      vec3 middle=mix(vec3(.377,.132,.44),vec3(.87,.258,.253),glow);
      vec3 blue=vec3(.023,.047,.275);
      vec3 clearSky=mix(near,middle,smoothstep(.014,.284,h));
      clearSky=mix(clearSky,blue,smoothstep(.218,.61,h));
      clearSky+=vec3(.449,.207,.223)*exp(-abs(h-.134)*11.)*(.26+.74*glow);
      vec3 shaft=vec3(1.,.53,.16);
    #else
      vec3 near=mix(vec3(.638,.958,1.29),vec3(1.24,1.09,.876),glow);
      vec3 middle=vec3(.037,.463,.982);
      vec3 blue=vec3(.014,.079,.546);
      vec3 clearSky=mix(near,middle,smoothstep(-.032,.246,h));
      clearSky=mix(clearSky,blue,smoothstep(.16,.718,h));
      vec3 shaft=vec3(1.,.913,.652);
    #endif
    clearSky+=shaft*(.153*glow+.532*glare);
    float solar=smoothstep(.998919,.99913,s);

    #ifdef DUSK
      vec2 uv=vec2(u+.188+phase*.000079,e*(1.56-.15*sin(ray.x*7.))/.785398);
    #else
      vec2 uv=vec2(u+phase*.000056,e/.785398);
    #endif
    vec3 vapor=clouds(uv);
    vec2 iceUv=vec2(uv.x+.041+phase*.000194,e/.785398);
    float ice=clouds(iceUv).b*(1.-smoothstep(.62,.972,iceUv.y));
    float ring=sin(acos(s)*7.55);
    float halo=ring*ring*pow(s,27.);
    clearSky+=shaft*.42*halo;
    #ifdef DUSK
      clearSky+=ice*(vec3(.386,.095,.094)+shaft*glow*.386);
    #else
      clearSky+=ice*vec3(.218,.243,.32);
    #endif
    float cover=vapor.r*smoothstep(.001,.035,h)*(1.-smoothstep(.873,.989,uv.y));
    float key=.273*smoothstep(.147,.454,vapor.g)
             +.445*smoothstep(.42,.675,vapor.g)
             +.271*smoothstep(.77,.924,vapor.g);
    #ifdef DUSK
      vec3 light=mix(vec3(.22,.096,.322),vec3(1.16,.426,.318),key);
      light+=vec3(.565,.212,.137)*(1.-key*.37)*glow;
      light+=vec3(.343,.216,.037)*smoothstep(.774,.913,vapor.g);
      cover*=1.-.55*glare;
    #else
      vec3 light=mix(vec3(.194,.395,.826),vec3(1.012,1.08,1.15),key);
      light+=vec3(.318,.248,.188)*smoothstep(.802,.916,key);
    #endif
    vec2 looseUV=uv*vec2(-1.,2.29)+vec2(.13-phase*.00031,.04);
    float loose=clouds(looseUV).r;
    clearSky=mix(clearSky,shaft,.23*loose*(1.-smoothstep(.18,.345,uv.y))*smoothstep(.011,.093,uv.y));
    vec3 col=mix(clearSky,light,cover*(1.-line*.471));
    col+=shaft*.41*glare+vec3(2.11,1.97,1.52)*solar;
    gl_FragColor=vec4(col,1.);
  }
`;

export const createSky = (sunDirNorm: THREE.Vector3, dusk: boolean) => {
  const skyGeo = new THREE.SphereGeometry(1450, 32, 20);
  const bank = new THREE.TextureLoader().load('/assets/scenery/sky.png');
  bank.wrapS = THREE.RepeatWrapping;
  const skyUniforms = {
    uSunDir: { value: sunDirNorm },
    matte: { value: bank },
    phase: { value: 0 },
  };
  const skyMat = new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    defines: dusk ? { DUSK: 1 } : {},
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  skyMesh.name = 'CloudBank';
  skyMesh.layers.enable(WATER_LAYER);

  return {
    mesh: skyMesh,
    update(elapsedSec: number, cameraPos: THREE.Vector3) {
      skyMesh.position.copy(cameraPos);
      skyUniforms.phase.value = elapsedSec;
    },
    // The course owns the geometry and material. Its disposal pass cannot see shader samplers.
    dispose: () => bank.dispose(),
  };
};
