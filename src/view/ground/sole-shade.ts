import * as THREE from 'three';
import { stridePlane } from './stride-plane';
import type { RunnerSnapshot } from '@shared/index';
import type { Cast } from '../athlete';
import { castModels } from '../athlete-cue';

const pairs = 2 * castModels.length;
const position = 'varying vec3 stridePoint;\n';
const shade = /*glsl*/ `
  uniform int shoeCount;
  uniform int planted;
  uniform float roll;
  uniform vec3 treadBack[${pairs}];
  uniform vec3 treadBall[${pairs}];
  uniform vec3 treadEnd[${pairs}];
  float insoles(vec3 q, vec3 a, vec3 b, float radius){
    vec3 bone=b-a;
    float t=clamp(dot(q.xz-a.xz,bone.xz)/max(.0001,dot(bone.xz,bone.xz)),0.,1.);
    vec3 delta=a+t*bone-q;
    float height=max(0.,delta.y);
    float width=radius+height*.62;
    float dist=dot(delta.xz,delta.xz)/(width*width);
    float rangeMask=smoothstep(-.066,-.006,delta.y)*(1.-smoothstep(.055,.335,height));
    return exp2(-1.93*dist-13.2*height)*rangeMask;
  }
  float ambientUnderFeet(vec3 p){
    float cover=0.;
    for(int i=0;i<${pairs};i++){
      if(i>=shoeCount)break;
      vec3 heel=treadBack[i];
      vec3 ball=treadBall[i];
      vec3 tip=treadEnd[i];
      vec3 end=tip+(tip-ball)*.83;
      float arch=insoles(p,heel-(ball-heel)*.18,ball,.126);
      float toes=insoles(p,ball,end,.132);
      cover=max(cover,max(arch,toes));
      if(i==planted){
        // Spread the contact patch at compression, then leave only the
        // loaded forefoot. The skinned pad height still gates the shadow.
        float load=smoothstep(0.,.28,roll)*(1.-smoothstep(.72,1.,roll));
        vec3 back=mix(heel,ball,smoothstep(.32,.87,roll));
        float rubber=insoles(p,back,tip,.126+.074*load);
        cover=max(cover,min(1.,rubber*(1.+.74*load)));
      }
    }
    return cover;
  }
`;

export function soleShade(roads: THREE.Material[]) {
  const buffer = () => ({ value: Array.from({ length: pairs }, () => new THREE.Vector3()) });
  const treadBack = buffer(),
    treadBall = buffer(),
    treadEnd = buffer(),
    shoeCount = { value: 0 },
    planted = { value: -1 },
    roll = { value: 0 };
  for (const m of roads) {
    const before = m.onBeforeCompile,
      prior = m.customProgramCacheKey();
    m.customProgramCacheKey = () => prior + '-rubber';
    m.onBeforeCompile = (s, r) => {
      before.call(m, s, r);
      Object.assign(s.uniforms, { treadBack, treadBall, treadEnd, shoeCount, planted, roll });
      s.vertexShader =
        position +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
      stridePoint=(modelMatrix*vec4(transformed,1.)).xyz;`,
        );
      s.fragmentShader =
        position +
        shade +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        outgoingLight*=mix(vec3(1.),vec3(.18,.231,.353),ambientUnderFeet(stridePoint));
        #include <opaque_fragment>
      `,
        );
    };
  }
  const project = stridePlane(roads);
  return (field: readonly RunnerSnapshot[], cast: Cast | null) => {
    const player = field.find((r) => r.isPlayer);
    project(player && cast?.get(player.id)?.root.visible ? player : undefined);
    let n = 0;
    planted.value = -1;
    for (const runner of field) {
      const body = cast?.get(runner.id);
      if (!body?.root.parent?.visible || !body.root.visible) continue;
      body.root.updateMatrixWorld(true);
      for (const side of ['left', 'right'] as const) {
        if (n >= pairs) break;
        if (!body.probe.shade(side, treadBack.value[n]!, treadBall.value[n]!, treadEnd.value[n]!))
          continue;
        const step = runner.lastContact;
        if (runner.isPlayer && runner.finishTick === null && step?.foot === side) {
          const phase = THREE.MathUtils.euclideanModulo(runner.stridePhase / (2 * Math.PI), 1);
          const progress = phase - (side === 'left' ? 0 : 0.5);
          if (progress >= 0 && progress < step.stance) {
            planted.value = n;
            roll.value = progress / step.stance;
          }
        }
        n++;
      }
    }
    shoeCount.value = n;
  };
}
