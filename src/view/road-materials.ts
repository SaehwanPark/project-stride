import { signCoordinates } from './turn-paint';
import type { CompiledTrack } from '@sim/track-math';
import { waterReflection } from './water-reflection';
import * as THREE from 'three';
import type { Deck } from '@sim/junctions';

export const roadMesh = (strip: Deck, material: THREE.Material, track: CompiledTrack) => {
  const { vertices: positions, indices, rows } = strip;
  const uvs = rows.flatMap((v, i) => [
    strip.seamSide === -1 ? strip.seamU![i]! : 0,
    v,
    strip.seamSide === 1 ? strip.seamU![i]! : 1,
    v,
  ]);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  signCoordinates(geometry, track, strip);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
};

/** Shallow running water over a separate pebble bed. Waves stay fixed in world space. */
export const floodFilm = (dusk: boolean) => {
  const mirror = waterReflection();
  const clock = { value: 0 };
  const material = new THREE.ShaderMaterial({
    defines: dusk ? { DUSK: 1 } : {},
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { time: clock, ...mirror.uniform },
    vertexShader: `
      attribute vec2 junction;varying vec2 route;
      varying vec3 point;
      varying vec3 axis;
      varying float edge;
      void main(){
        route=junction;
        point=(modelMatrix*vec4(position,1.)).xyz;
        axis=normalize(mat3(modelMatrix)*normal);
        edge=uv.x * 2. - 1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float time;
      uniform sampler2D silhouette;
      uniform mat4 reflected;
      uniform float reflection;
      varying vec2 route;
      varying vec3 point;
      varying vec3 axis;
      varying float edge;
      void main(){
        vec2 p=point.xz;
        float wave=sin(dot(p,vec2(2.2,4.3))-time*2.)*0.045
          +sin(dot(p,vec2(-6.7,3.9))+time*2.5)*0.025;
        float ripple=cos(p.y*13.1+sin(p.x*3.4)+time*3.)*0.018;
        vec3 n=normalize(axis*sign(axis.y)+vec3(wave,0.,ripple+wave*.5));
        vec3 v=normalize(cameraPosition-point);
        float f=pow(1.-clamp(dot(n,v),0.,1.),3.);
        vec3 r=reflect(-v,n);
        vec3 horizon=mix(vec3(.27,.52,.65),vec3(.066,.29,.59),smoothstep(.1,.82,r.y));
        #ifdef DUSK
          horizon=mix(vec3(1.,.42,.17),vec3(.28,.20,.58),smoothstep(.03,.58,r.y));
          float glint=pow(max(dot(r,normalize(vec3(-1.,.14,-.1))),0.),110.);
        #else
          float glint=pow(max(dot(r,normalize(vec3(.51,.63,-.57))),0.),110.);
        #endif
        vec3 water=mix(vec3(.028,.185,.196),horizon,.25+.7*f);
        float foam=smoothstep(.93,.992,abs(edge)+wave*.45);
        vec4 local=reflected*vec4(point,1.);
        float image=0.;
        if(reflection>0. && local.w>.1) {
          vec2 st=.5+.5*local.xy/local.w+vec2(wave*.074,ripple*.32);
          if(min(st.x,st.y)>0. && max(st.x,st.y)<1.)
            image=texture2D(silhouette,st).a;
        }
        float crest=smoothstep(.042,.061,wave+ripple)*exp(-.057*length(cameraPosition-point));
        water=mix(water,vec3(.008,.039,.081),image*.9);
        float u=edge*sign(route.y)*.5;
        // Let the submerged paint read through the water without hiding reflections.
        float clear=smoothstep(.997,.999,abs(route.y))*smoothstep(.098,.168,u)*(1.-smoothstep(.421,.478,u))*smoothstep(-.09,.53,route.x)*(1.-smoothstep(31.,41.,route.x));
        gl_FragColor=vec4(water+glint*.48+foam*vec3(.14,.23,.25)+crest*.28,.49+.31*f+.13*image-clear*0.162);
      }`,
  });
  return {
    material,
    mirror,
    update(t: number) {
      clock.value = t;
    },
  };
};
