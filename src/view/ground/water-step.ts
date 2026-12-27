import * as THREE from 'three';
import { footEffects } from './impact';
export const waterSteps = (scene: THREE.Scene) => footEffects(scene, buildWake(), vert, frag);

function buildWake() {
  const coords: number[] = [],
    index: number[] = [];
  // A shallow stream escapes on either side of the shoe. The remaining
  // strips are droplets, each with its own detachment time and trajectory.
  for (let i = 0; i < 60; i++) {
    const n = i < 2 ? 48 : 7;
    for (let j = 0; j <= n; j++) {
      const k = coords.length / 3;
      coords.push(j / n, 0, i, j / n, 1, i);
      if (j > 0) index.push(k - 2, k - 1, k, k - 1, k + 1, k);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3));
  shape.setIndex(index);
  return shape;
}

const vert = /*glsl*/ `
 uniform float age,power,seed;
 varying vec3 wet;
 varying float cover;
 float fluid(float n){return fract(42.5943*sin(n*213.391+seed));}
 void main(){
   float t=age+.009;
   float id=position.z;
   float side=mod(id,2.)<1.?-1.:1.;
   float v=position.x;
   float u=position.y;
   vec4 eye;
   if(id<2.){
     float j=sin(14.*v+seed*side)+.51*sin(36.*v+side*seed);
     float life=max(0.,t-.022*v);
     float back=1.-v;
     float delta=life*power;
     float bend=pow(max(0.,sin(3.14159*v)),.55);
     float air=clamp(1.-life*5.32,0.,1.);
     float rise=life*power*max(0.,1.28+.62*back+.44*j-7.6*life);
     float x=side*(.048+delta*(.73+.36*back+.135*j)+u*(.026+.49*delta));
     float z=.072-.221*back+delta*(.611-2.19*back)+u*.021*j;
     float y=.008+u*rise*bend*.69;
     eye=modelViewMatrix*vec4(x,y,z,1.);
     cover=bend*air*(.38+.31*u+.18*j)*(.65+.37*power);
     wet=vec3(v,u,j);
   } else {
     float s=fluid(id);
     float l=fluid(id+74.);
     float arc=fluid(id+120.);
     float lag=.027*s+.012*l;
     float life=max(0.,t-lag);
     float small=step(.59,arc);
     float force=mix(1.,.44,small);
     vec3 launch=vec3(side*(.49+1.52*arc),(.88+1.04*l+.69*arc)*force,.47-2.42*s);
     vec3 p=vec3(side*(.05+.032*l),.013,.052-.186*s);
     vec3 speed=power*launch;
     p+=speed*life;
     p.y-=5.26*life*life;
     speed.y-=10.52*life;
     vec3 axis=(modelViewMatrix*vec4(speed,0.)).xyz;
     vec2 dir=normalize(axis.xy+vec2(.0001));
     vec2 normal2=vec2(-dir.y,dir.x);
     float width=(.005+.013*l+.006*small)*power;
     float rad=width*sqrt(max(0.,4.*v*(1.-v)))*(.66+.37*v);
     eye=modelViewMatrix*vec4(p,1.);
     eye.xy+=dir*(v-.5)*(width*1.9+.015*length(axis.xy)*(1.-small)*max(0.,1.-2.3*t))+normal2*(2.*u-1.)*rad;
     cover=smoothstep(0.,.024,p.y)*smoothstep(0.,.014,life)*(1.-smoothstep(.108,.422,t));
     wet=vec3(v,u,2.+l);
   }
   gl_Position=projectionMatrix*eye;
 }`;
const frag = /*glsl*/ `
 varying vec3 wet;
 varying float cover;
 void main(){
   float weight=cover;
   vec3 color;
   if(wet.z<1.6){
      float stream=.5+.5*sin(wet.x*72.+wet.z*4.-wet.y*1.72);
      float rim=smoothstep(.73,.98,wet.y);
      weight*=.58+.4*stream+.25*rim;
      color=mix(vec3(.117,.613,.91),vec3(1.12,1.42,1.59),.25+.27*stream+.47*rim);
   }else{
      weight*=1.-smoothstep(.38,.52,abs(wet.y-.5));
      color=mix(vec3(.309,.898,1.08),vec3(1.81,1.93,2.02),smoothstep(.11,.75,wet.x)+.21*(wet.z-2.));
   }
   gl_FragColor=vec4(color,clamp(weight,0.,.94));
 }`;
