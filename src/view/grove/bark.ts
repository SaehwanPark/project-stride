import * as THREE from 'three';
import type { Paint } from '../coast/painted-faces';
import type { Point } from '../coast/coast-models';

type Knot = readonly [Point, number];
const curved = (path: Knot[]): Knot[] => {
  if (path.length < 3) return path;
  const stride = path.length > 3 ? 4 : 2;
  const spine = new THREE.CatmullRomCurve3(path.map(([p]) => new THREE.Vector3(...p)));
  const end = (path.length - 1) * stride;
  const points: Knot[] = [];
  for (let j = 0; j < end; j++) {
    const i = Math.floor(j / stride);
    const width = THREE.MathUtils.lerp(path[i]![1], path[i + 1]![1], (j % stride) / stride);
    points.push([spine.getPoint(j / end).toArray(), width]);
  }
  points.push(path[path.length - 1]!);
  return points;
};

export const woodcut = (ink: Paint, dusk: boolean) => {
  const sun = new THREE.Vector3(
    ...(dusk ? ([-1, 0.19, -0.1] as const) : ([0.48, 0.68, -0.55] as const)),
  ).normalize();
  const face = new THREE.Vector3(),
    color = new THREE.Color(),
    bark = new THREE.Color();
  const line = (knots: Knot[], stamp: number) => {
    const path = curved(knots);
    const side = new THREE.Vector3(),
      along = new THREE.Vector3(),
      other = new THREE.Vector3();
    const count = knots.length > 3 ? 19 : knots[0]![1] > 0.19 ? 10 : 6;
    let prev = -1;
    for (const [j, [pt, radius]] of path.entries()) {
      along
        .fromArray(path[j + 1]?.[0] ?? pt)
        .sub(other.fromArray(path[j - 1]?.[0] ?? pt))
        .normalize();
      if (!j) other.set(0, 0, 1);
      else other.crossVectors(along, side);
      side.crossVectors(other, along).normalize();
      other.crossVectors(along, side);
      const contour: Point[] = [],
        shades: number[] = [];
      for (let i = 0; i < count; i++) {
        const a = (i * Math.PI * 2) / count + stamp + 0.019 * j;
        face.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a));
        const fold = Math.sin(3 * a - stamp) + 0.51 * Math.sin(7 * a + 0.176 * j + stamp);
        const width = radius * (1.022 + 0.106 * fold);
        contour.push([pt[0] + face.x * width, pt[1] + face.y * width, pt[2] + face.z * width]);
        const gleam = THREE.MathUtils.smoothstep(face.dot(sun), 0.481, 0.843);
        const dapple = 0.47 * Math.sin(pt[1] * 1.44 + stamp) + 0.21 * Math.sin(a * 5 + pt[1] * 2.7);
        shades.push(0.94 + 0.092 * fold + dapple * 0.29 + gleam * 0.88);
      }
      prev = ink.band(contour, (i) => color.copy(bark).multiplyScalar(shades[i]!), prev);
    }
  };
  return { bark, line };
};

const grain = /* glsl */ `
varying vec3 trunkP;
float fleck(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
float splitBark(vec2 p){
  vec2 f=fract(p),a=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(fleck(a),fleck(a+vec2(1.,0.)),f.x),
             mix(fleck(a+vec2(0.,1.)),fleck(a+vec2(1.)),f.x),f.y);
}
vec3 lenticels(vec3 c,vec3 p){
  vec2 plan=p.xz*2.7;
  float layer=p.y*2.85+.75*sin(p.x+p.z)+splitBark(plan*.71);
  float ridge=splitBark(plan+layer*.181);
  float ochre=splitBark(vec2(plan.x+plan.y*.546,layer*2.34)+ridge*.35);
  float light=smoothstep(.718,.941,ochre);
  float dipped=smoothstep(.61,.88,ridge);
  float shade=smoothstep(.117,.45,ochre);
  return c*(.97+ridge*.13+.24*light-.17*dipped-.12*(1.-shade))+vec3(.009,.005,.002)*light;
}
`;
export const cherryBark = () => {
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.vertexShader =
      'varying vec3 trunkP;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\ntrunkP=position;',
      );
    s.fragmentShader =
      grain +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb=lenticels(diffuseColor.rgb,trunkP);',
      );
  };
  return m;
};
