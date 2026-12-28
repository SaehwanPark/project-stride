import * as THREE from 'three';
import type { RunnerSnapshot, Vec3 } from '@shared/index';
import { isolStride, push, stepHeading } from '@sim/isol-stride';

const { smoothstep } = THREE.MathUtils;

// Material coordinate along the local tangent. It is linear throughout
// the footprint. Ease the derivative to 1, then join the stationary deck.
// The largest negative slope of h is .7*1.5/5.15, so even at the speed
// cap this map never folds or reverses the grain.
function offset(d: number) {
  if (d <= 0.55) return d;
  if (d < 0.85) return d - (d - 0.55) ** 2 / 0.6;
  return 0.7 * (1 - smoothstep(d, 0.85, 6));
}

const direction = (r: RunnerSnapshot) => stepHeading(r.speed, r.lateralVel, r.stridePhase);

function groundScale(r: RunnerSnapshot, cos: number) {
  if (!r.isPlayer) return 1;
  // In a lane change the distance travelled per metre of s is 1 / cos.
  const k = isolStride(r.speed, r.style, r.strideLoad).scale * cos;
  if (r.stridePhase >= Math.PI) return k;
  return 1 + (k - 1) * smoothstep(r.stridePhase / (2 * Math.PI), push.stance, 0.5);
}

function tangent(out: THREE.Vector3, r: RunnerSnapshot, along: number, across: number) {
  const { forward: a, right: b } = r;
  return out.set(
    along * a.x + across * b.x,
    along * a.y + across * b.y,
    along * a.z + across * b.z,
  );
}

// A simulation footprint never moves. Express that SAME material point
// on the deck seen by the runner. Keep official s, lateral motion, rivals,
// collision height and the scoring stripe in their original coordinates.
export function onDeck(target: THREE.Vector3, anchor: Vec3, r: RunnerSnapshot) {
  const { cos, sin } = direction(r);
  const scale = groundScale(r, cos);
  target.copy(anchor);
  if (scale === 1) return target;
  target.sub(r.worldPos);
  const along = target.dot(r.forward);
  const across = target.dot(r.right);
  const z = along * cos + across * sin;
  const x = Math.abs(across * cos - along * sin);
  const y = Math.abs(target.dot(r.up));
  const excess =
    (1 / scale - 1) * (1 - smoothstep(x, 0.34, 0.89)) * (1 - smoothstep(y, 0.18, 0.62));
  const d = Math.abs(z);
  let near = d / (1 + excess);
  if (near > 0.55 && d < 6) {
    // Only used by a departing mark, outside the contact patch.
    let far = d;
    for (let i = 0; i < 14; i++) {
      const middle = (near + far) * 0.5;
      if (middle + excess * offset(middle) > d) far = middle;
      else near = middle;
    }
  }
  return tangent(target, r, cos, sin)
    .multiplyScalar(d < 6 ? Math.sign(z) * near - z : 0)
    .add(anchor);
}

// Sample the existing road material with the inverse of onDeck. Use the
// triangle's actual UV differential (including bends, bank and seams).
// No clock, camera direction, post-processing or particle system participates.
const metric = /* glsl */ `
  uniform vec3 stepOrigin;
  uniform vec3 stepAxis;
  uniform vec3 stepAcross;
  uniform vec3 stepUp;
  uniform float stepExtra;
  vec2 surfaceAt(vec3 point,vec2 uv){
    vec3 a=dFdx(point), b=dFdy(point);
    vec2 u=dFdx(uv), v=dFdy(uv);
    vec3 p=point-stepOrigin;
    float z=dot(p,stepAxis), d=abs(z);
    float x=abs(dot(p,stepAcross)), y=abs(dot(p,stepUp));
    if(stepExtra==0.||d>=6.||x>=.89||y>=.62)return uv;
    float h=d<.55?d:(d<.85?d-(d-.55)*(d-.55)/.6:.7*(1.-smoothstep(.85,6.,d)));
    float ds=sign(z)*stepExtra*h*(1.-smoothstep(.34,.89,x))*(1.-smoothstep(.18,.62,y));
    vec3 normal=cross(a,b);
    float area=dot(normal,normal);
    if(area<1e-20)return uv;
    vec2 gradient=u*dot(cross(stepAxis,b),normal)+v*dot(cross(a,stepAxis),normal);
    return uv+ds*gradient/area;
  }
`;

export function stridePlane(roads: THREE.Material[]) {
  const extra = { value: 0 };
  const origin = { value: new THREE.Vector3() },
    axis = { value: origin.value.clone() };
  const across = { value: origin.value.clone() },
    up = { value: origin.value.clone() };
  const uniforms = {
    stepOrigin: origin,
    stepAxis: axis,
    stepAcross: across,
    stepUp: up,
    stepExtra: extra,
  };
  for (const road of roads) {
    const before = road.onBeforeCompile,
      key = road.customProgramCacheKey();
    road.customProgramCacheKey = () => key + '-stride-plane';
    road.onBeforeCompile = (s, r) => {
      before.call(road, s, r);
      Object.assign(s.uniforms, uniforms);
      const map = THREE.ShaderChunk.map_fragment.replace(
        'vMapUv',
        'surfaceAt(stridePoint, vMapUv)',
      );
      s.fragmentShader = metric + s.fragmentShader.replace('#include <map_fragment>', map);
    };
  }
  return (runner?: RunnerSnapshot) => {
    if (!runner) {
      extra.value = 0;
      return;
    }
    const { cos, sin } = direction(runner);
    extra.value = 1 / groundScale(runner, cos) - 1;
    origin.value.copy(runner.worldPos);
    tangent(axis.value, runner, cos, sin);
    tangent(across.value, runner, -sin, cos);
    up.value.copy(runner.up);
  };
}
