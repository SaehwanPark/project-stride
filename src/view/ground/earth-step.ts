import * as THREE from 'three';
import { footEffects } from './impact';

export function earthSteps(scene: THREE.Scene) {
  const points: number[] = [],
    index: number[] = [];
  for (let piece = 0; piece < 21; piece++)
    for (let row = 0; row <= 5; row++) {
      const j = points.length / 3;
      points.push(-1, row / 5, piece, 1, row / 5, piece);
      if (row) index.push(j - 2, j - 1, j, j - 1, j + 1, j);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.setIndex(index);
  return footEffects(scene, geo, vert, frag);
}

const vert = /*glsl*/ `
 uniform float age,power,seed,turf;
 varying vec4 vertexColor;
 varying vec2 dust;
 float tumble(float id){
    vec2 q=fract(vec2(.317,.769)*id+seed);
    return fract(32.15*dot(q,q.yx+.16));
 }
 void main(){
    float piece=position.z;
    float a=tumble(piece+.6),b=tumble(piece+23.7),c=tumble(piece+71.8);
    float t=max(0.,age+.007-.025*a);
    vec2 uv=position.xy;
    vec3 p=vec3(.068*(2.*a-1.),.011,.029-.171*c);
    float cap=clamp(1.6*power,0.,1.);
    vec4 projected;
    if(piece<14.){
      float rise=.843+1.52*b;
      vec3 velocity=vec3((a-.5)*2.49,rise,-.67-c*2.85);
      float lift=t*power;
      p+=lift*velocity;
      p.y-=t*t*5.93;
      float rot=age*(14.+16.*a)+seed+piece;
      float v=uv.y;
      float w=4.*v*(1.-v);
      float blade=mix(.017+.021*c,.026+.077*c,turf);
      float thick=mix(.014+.016*a,.007+.007*a,turf);
      float spread=mix(.41+.6*w,w*(1.44-.9*v),turf);
      vec2 crossSection=vec2(uv.x*spread*thick+.022*turf*w,(v-.5)*blade);
      vec2 curve=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*crossSection;
      float tilt=piece*1.473+age*24.;
      vec3 offset=vec3(curve.x*cos(tilt),curve.y,curve.x*sin(tilt));
      projected=modelViewMatrix*vec4(p+offset,1.);
      vec3 shade=mix(vec3(.161,.041,.016),vec3(.031,.195,.04),turf);
      vec3 sun=mix(vec3(.94,.457,.151),vec3(.764,1.05,.183),turf);
      float color=clamp(.5+.28*uv.x+.4*v-.37*b,.0,1.);
      float alpha=smoothstep(-.011,.046,p.y)*(1.-smoothstep(.135,.371,t))*cap;
      vertexColor=vec4(mix(shade,sun,color*color),alpha);
      dust=vec2(0.);
    } else {
      vec3 velocity=vec3((a-.5)*2.4,.35+.46*b,-1.-c*1.68);
      p+=velocity*power*t;
      p.y-=.64*t*t;
      projected=modelViewMatrix*vec4(p,1.);
      vec2 q=vec2(uv.x,uv.y*2.-1.);
      projected.xy+=q*vec2(.26+.53*t,.15+.43*t)*power*(.37+c);
      float opacity=.287*smoothstep(0.,.047,t)*(1.-smoothstep(.083,.409,t));
      vertexColor=vec4(mix(vec3(.65,.278,.115),vec3(1.157,.799,.477),a),opacity*(1.-turf));
      dust=q;
    }
    gl_Position=projectionMatrix*projected;
 }`;
const frag = /*glsl*/ `
 varying vec4 vertexColor;
 varying vec2 dust;
 void main(){
    vec4 paint=vertexColor;
    float haze=max(0.,1.-dot(dust.xy,dust.xy));
    paint.a*=haze*haze;
    gl_FragColor=paint;
 }`;
