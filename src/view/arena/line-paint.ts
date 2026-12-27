import * as THREE from 'three';
import { MAIN_BRANCH_ID } from '@shared/branded';
import { sampleTrackAtNormalizedT, type CompiledTrack } from '@sim/track-math';

// Draw on the asphalt triangles themselves. A second horizontal plane can
// cover a shoe or detach on the approach to the starting arch.
function gate(track: CompiledTrack, t: number) {
  const { position, forward } = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, t);
  const yaw = Math.atan2(forward.x, forward.z);
  return new THREE.Matrix4()
    .makeRotationY(yaw)
    .setPosition(position.x, position.y, position.z)
    .invert();
}

const markings = /* glsl */ `
  float lane = abs(vMapUv.x-.5);
  float rim = 1.-smoothstep(.457,.473,lane);
  float x = gateFinish.x;
  float z = gateFinish.z;
  float dx=clamp(fwidth(x),.001,.37);
  float dz=clamp(fwidth(z),.001,.62);
  float ds=clamp(fwidth(gateStart.z),.001,.62);
  vec3 milk=vec3(.817,.87,.839);
  vec3 sun=vec3(1.07,.621,.077);
  vec3 ink=vec3(.015,.026,.049);
  if (abs(x)<9.8 && abs(gateFinish.y)<1.12 && abs(z)<2.24) {
    float square=.595;
    vec2 wave=sin(vec2(x,z)*3.141593/square);
    vec2 soft=smoothstep(-vec2(dx,dz)*3.1,vec2(dx,dz)*3.1,wave);
    float black=mix(soft.x,1.-soft.x,soft.y);
    float margin=1.-smoothstep(1.19-dz,1.19+dz,abs(z));
    vec3 pigment=mix(milk,ink,black);
    pigment=mix(pigment,sun,1.-smoothstep(.046,.096,abs(z)));
    diffuseColor.rgb=mix(diffuseColor.rgb,pigment,.88*rim*margin);
    float stripes=1.-smoothstep(.077-dz,.077+dz,abs(abs(z)-1.386));
    diffuseColor.rgb=mix(diffuseColor.rgb,milk,stripes*rim);
  }
  if(abs(gateStart.x)<9.8 && abs(gateStart.y)<1.31 && abs(gateStart.z)<2.44){
    float mark=1.-smoothstep(.165-ds,.165+ds,abs(gateStart.z));
    float rung=1.-smoothstep(.09-ds,.09+ds,abs(gateStart.z+.495));
    float ends=1.-smoothstep(.128,.16,abs(fract(gateStart.x*.379)-.5));
    diffuseColor.rgb=mix(diffuseColor.rgb,milk,mark*rim);
    diffuseColor.rgb=mix(diffuseColor.rgb,sun,rung*rim*ends);
  }
`;
export function linePaint(track: CompiledTrack, material: THREE.Material) {
  const arch = track.props.find((p) => p.kind === 'start_gate' && p.t < 0.5);
  const start = { value: gate(track, arch?.t ?? 0.012) };
  const finish = { value: gate(track, 1) };
  const before = material.onBeforeCompile,
    prev = material.customProgramCacheKey();
  material.customProgramCacheKey = () => prev + '-timing';
  material.onBeforeCompile = (s, r) => {
    before.call(material, s, r);
    Object.assign(s.uniforms, { lineOrigin: start, lineTarget: finish });
    const points = 'varying vec3 gateStart; varying vec3 gateFinish;\n';
    s.vertexShader =
      'uniform mat4 lineOrigin; uniform mat4 lineTarget;\n' +
      points +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
    gateStart=(lineOrigin*modelMatrix*vec4(position,1.)).xyz;
    gateFinish=(lineTarget*modelMatrix*vec4(position,1.)).xyz;`,
      );
    s.fragmentShader =
      points +
      s.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\n{' + markings + '}\n',
      );
  };
}
