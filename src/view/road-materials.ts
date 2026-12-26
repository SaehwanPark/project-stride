import * as THREE from 'three';
import { interpolateSampleAtS, type SplineSample } from '@sim/track-math';
import { TREAD_METERS, treadPoint } from '@sim/tread';

/** Each interval changes material where the simulation switches its nearest sample. */
export const surfaceBands = (samples: readonly SplineSample[]) => {
  const bands: SplineSample[][] = [];
  let lane: SplineSample[] = [];
  for (let i = 0; i < samples.length; i++) {
    const current = samples[i]!;
    const previous = samples[i - 1];
    if (previous && current.surface !== previous.surface) {
      const seam = interpolateSampleAtS(samples, (previous.s + current.s) / 2);
      lane.push(seam);
      bands.push(lane);
      lane = [{ ...seam, surface: current.surface }];
    }
    lane.push(current);
  }
  if (lane.length > 1) bands.push(lane);
  return bands;
};

export const graniteFlight = (
  samples: readonly SplineSample[],
  lane: readonly SplineSample[],
  material: THREE.Material,
  branch: boolean,
) => {
  const positions: number[] = [],
    uvs: number[] = [],
    indices: number[] = [];
  const first = lane[0]!.s;
  const last = lane[lane.length - 1]!.s;
  const length = samples[samples.length - 1]!.s;
  const row = (s: number, center: number, v: number) => {
    const sample = interpolateSampleAtS(samples, s);
    const offset = branch ? THREE.MathUtils.smoothstep(Math.min(s, length - s), 11, 28) : 1;
    for (const side of [-1, 1]) {
      const p = treadPoint(samples, sample, (side * sample.width) / 2, center);
      positions.push(p.x, p.y - 0.015 + offset * 0.035, p.z);
      uvs.push(side === -1 ? 0 : 1, v);
    }
    const base = positions.length / 3 - 4;
    if (base >= 0) indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  };
  let prevCenter: number = first;
  for (let i = Math.floor(first / TREAD_METERS); i * TREAD_METERS < last; i++) {
    const a = Math.max(first, i * TREAD_METERS);
    const b = Math.min(last, (i + 1) * TREAD_METERS);
    const center = (i + 0.5) * TREAD_METERS;
    // Draw the edge as a vertical face rather than painting a shadow on a slope.
    if (i === Math.floor(first / TREAD_METERS)) row(a, first, i / 16);
    row(a, center, (i + 0.02) / 16);
    row(b, center, (i + 0.93) / 16);
    prevCenter = center;
  }
  row(last, last, (prevCenter / TREAD_METERS + 0.5) / 16);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
};

/** Shallow running water over a separate pebble bed. Waves stay fixed in world space. */
export const floodFilm = () => {
  const clock = { value: 0 };
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { time: clock },
    vertexShader: `
      varying vec3 point;
      varying vec3 axis;
      varying float edge;
      void main(){
        point=(modelMatrix*vec4(position,1.)).xyz;
        axis=normalize(mat3(modelMatrix)*normal);
        edge=uv.x * 2. - 1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float time;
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
        float glint=pow(max(dot(r,normalize(vec3(.51,.63,-.57))),0.),110.);
        vec3 water=mix(vec3(.028,.185,.196),horizon,.25+.7*f);
        float foam=smoothstep(.93,.992,abs(edge)+wave*.45);
        gl_FragColor=vec4(water+glint*.48+foam*vec3(.14,.23,.25),.39+.37*f);
      }`,
  });
  return {
    material,
    update(t: number) {
      clock.value = t;
    },
  };
};
