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
  signCoordinates(geometry, track, strip);
  // A riser and its tread meet at a hard edge. Retain all triangle positions and UVs.
  const deck = strip.surface === 'stairs' ? geometry.toNonIndexed() : geometry;
  deck.computeVertexNormals();
  const mesh = new THREE.Mesh(deck, material);
  mesh.receiveShadow = true;
  return mesh;
};

/** Shallow running water over a separate pebble bed. Waves stay fixed in world space. */
export const floodFilm = (dusk: boolean, track: CompiledTrack) => {
  const mirror = waterReflection(track);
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
      uniform sampler2D bankView;
      uniform mat4 reflected;
      uniform float reflection;
      varying vec2 route;
      varying vec3 point;
      varying vec3 axis;
      varying float edge;
      void main(){
        vec2 p=point.xz;
        vec3 toEye=cameraPosition-point;
        float range=length(toEye);
        vec3 v=normalize(toEye);
        float rip=sin(dot(p,vec2(2.97,2.7))+time*2.5+sin(p.x*4.-time*.65)*.93);
        float detail=cos(dot(p,vec2(-3.68,8.5))+time*2.1+sin(p.y*5.-time)*1.13);
        float shallow=sin(dot(p,vec2(12.57,9.01))-time*2.3+rip*1.25);
        vec2 wave=vec2(.029*rip-.014*detail,.023*detail+.018*rip+.017*shallow);
        vec3 n=normalize(axis*sign(axis.y)+vec3(wave.x,0.,wave.y));
        float f=pow(1.-clamp(dot(n,v),0.,1.),3.);
        vec3 r=reflect(-v,n);
        #ifdef DUSK
          vec3 horizon=mix(vec3(1.,.347,.139),vec3(.27,.101,.432),smoothstep(.03,.58,r.y));
          vec3 sun=normalize(vec3(-1.,.19,-.10));
          vec3 tint=vec3(.12,.152,.214);
          vec3 sheen=vec3(1.12,.66,.35);
        #else
          vec3 horizon=mix(vec3(.386,.73,.938),vec3(.046,.271,.553),smoothstep(.06,.73,r.y));
          vec3 sun=normalize(vec3(.48,.68,-.55));
          vec3 tint=vec3(.009,.221,.291);
          vec3 sheen=vec3(1.09,1.08,.964);
        #endif
        vec4 local=reflected*vec4(point,1.);
        float actor=0.;
        if(reflection>0. && local.w>.1){
          vec2 st=.5+.5*local.xy/local.w;
          st+=wave*vec2(.22,.43)*smoothstep(.66,5.1,range);
          float fade=smoothstep(0.,.054,min(min(st.x,st.y),1.-max(st.x,st.y)));
          vec4 mirrored=texture2D(bankView,st);
          // The race ink pass reserves zero alpha for the players' skins.
          float strength=reflection*fade*(1.-smoothstep(29.,64.,range));
          actor=(1.-mirrored.a)*strength;
          horizon=mix(horizon,mirrored.rgb,strength);
        }
        vec3 color=mix(tint,horizon,.31+.59*f+.105*actor);
        color=mix(color,horizon*vec3(.45,.59,.73),actor*.87);
        float flash=pow(max(dot(r,sun),0.),176.);
        float crown=smoothstep(.956,.998,.51*shallow+.32*detail+.17*rip);
        float side=abs(edge);
        float nearBank=smoothstep(.83,1.,side);
        float milk=smoothstep(.948,.988,side+wave.x)*(1.-smoothstep(.81,1.,.31*rip+.69*shallow));
        float lace=1.-smoothstep(.028,.122,abs(side-.936+.023*rip+.012*detail));
        color+=sheen*(.57*flash+.063*lace+.21*milk+.32*crown*(.39+.5*nearBank));
        float u=edge*sign(route.y)*.5;
        float paint=smoothstep(.997,.999,abs(route.y))*smoothstep(.098,.168,u)*(1.-smoothstep(.421,.478,u))*smoothstep(-.09,.53,route.x)*(1.-smoothstep(31.,41.,route.x));
        gl_FragColor=vec4(color,clamp(.39+.46*f+.261*actor+.075*milk-.218*paint,.235,.95));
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
