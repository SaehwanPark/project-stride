import * as THREE from 'three';
import { crossingShader } from './crossing';

export interface CinematicPostFxHandle {
  readonly sceneTarget: THREE.WebGLRenderTarget;
  readonly material: THREE.ShaderMaterial;
  readonly quadScene: THREE.Scene;
  readonly quadCamera: THREE.OrthographicCamera;
  renderSceneAndFx(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    outTarget: THREE.WebGLRenderTarget | null,
    params: {
      stations?: THREE.Vector4;
      portrait?: boolean;
      focusDist: number;
      dofStrength: number;
      showcase: boolean;
      motionBlur: number;
      vignette: number;
      elapsedSec: number;
    },
  ): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

const POST_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Combined Broadcast Cinematic Post-FX Shader (Linear HDR Space):
 * 1. DepthTexture-driven Golden-Angle Bokeh Depth-of-Field (crisp hero, dreamy background!)
 * 2. Edge-weighted Radial High-Speed Motion Blur (Uma Musume sprint velocity punch!)
 * 3. Subtle Broadcast Vibrance & Soft Edge Vignette
 */
const POST_FRAG = /* glsl */ `
  #include <packing>

  uniform sampler2D pbDepth;
  uniform sampler2D pbInk;
  uniform float pbStrength;
  uniform float pbRecorded;
  uniform sampler2D tColor;
  uniform sampler2D tDepth;
  uniform vec2 uResolution;
  uniform float uCameraNear;
  uniform float uCameraFar;
  uniform float uFocusDist;
  uniform float uDofStrength;
  uniform bool uShowcase;
  uniform float uMotionBlur;
  uniform float uVignette;
  uniform float uTime;
  uniform vec4 venue;
  ${crossingShader}

  varying vec2 vUv;

  float linearViewDepth(vec2 uv) {
    float raw = texture2D(tDepth, uv).x;
    float viewZ = perspectiveDepthToViewZ(raw, uCameraNear, uCameraFar);
    return -viewZ;
  }

  void main() {
    float splitEdge = border(vUv);
    if (uPortrait && splitEdge < 0.) discard;
    vec2 centerVec = vUv - vec2(0.5);
    float edgeDist = length(centerVec);

    float depth = linearViewDepth(vUv);
    // Keep foreground hero & immediate running lane razor sharp!
    float distFromFocus = max(0.0, depth - uFocusDist - 1.8);
    float backBlur = clamp(distFromFocus / 48.0, 0.0, 1.0);
    // Gentle near-lens softening only if very close (< 40% focus dist)
    float nearBlur = clamp((uFocusDist * 0.42 - depth) / max(1.0, uFocusDist * 0.42), 0.0, 1.0) * 0.45;
    // Athletes use [0, 3/64] for surface codes. The scenery writes one.
    // This keeps their edges out of both lens filters.
    float tag=texture2D(tColor,vUv).a;
    float focus=1.-smoothstep(.06,.804,tag);
    float coc=max(backBlur,nearBlur)*uDofStrength*(1.-focus);

    vec3 col = texture2D(tColor, vUv).rgb;

    // Garage portraits dwell on the same backdrop. Fill the disc between distant
    // lights and reject the foreground runner by depth and coverage.
    if (uShowcase && coc > .0002) {
      vec2 radius=coc*vec2(uResolution.y/uResolution.x,1.);
      vec3 acc=col*.3;
      float total=.3;
      for(int i=0;i<72;i++){
        float f=float(i)+.5;
        float d=sqrt(f/72.);
        vec2 uv=vUv+radius*d*vec2(cos(f*2.3999632),sin(f*2.3999632));
        vec4 tap=texture2D(tColor,uv);
        float visibility=smoothstep(uFocusDist+1.4,uFocusDist+8.,linearViewDepth(uv));
        float factor=visibility*smoothstep(.06,.804,tap.a)*(1.-.86*d*d);
        acc+=factor*tap.rgb;
        total+=factor;
      }
      col=acc/total;
    } else if (coc > 0.0002) {
      // Broadcast lens.
      vec2 aspect = vec2(uResolution.y / max(1.0, uResolution.x), 1.0);
      vec3 acc = col;
      float wSum = 1.0;
      const float GOLDEN = 2.3999632;
      for (int i = 1; i <= 8; i++) {
        float fi = float(i);
        float r = sqrt(fi / 8.0) * coc;
        float ang = fi * GOLDEN;
        vec2 off = vec2(cos(ang), sin(ang)) * r * aspect;
        vec2 suv = clamp(vUv + off, vec2(0.001), vec2(0.999));
        float sDepth = linearViewDepth(suv);
        // Strongly reject sharp foreground silhouettes from smearing outward into blurred sky
        float w = mix(0.04, 1.0, smoothstep(depth - 1.4, depth + 0.8, sDepth));
        acc += texture2D(tColor, suv).rgb * w;
        wSum += w;
      }
      col = acc / wSum;
    }

    // 2. Radial speed blur.
    float blurMask = smoothstep(0.2, 0.68, edgeDist) * uMotionBlur*(1.-focus);
    if (blurMask > 0.001) {
      vec2 dir = normalize(centerVec + vec2(1e-5)) * blurMask * 0.011;
      float jitter = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      vec3 mAcc = vec3(0.0);
      float mSum = 0.0;
      for (int i = 0; i < 12; i++) {
        float fi = (float(i) + 0.5 + jitter * 0.6) / 12.0;
        float w = 1.0 - fi * 0.55;
        vec2 muv = clamp(vUv - dir * fi, vec2(0.001), vec2(0.999));
        mAcc += texture2D(tColor, muv).rgb * w;
        mSum += w;
      }
      col = mix(col, mAcc / mSum, 0.88);
    }

    // Fade scenery into the local air colour while keeping the pack distinct.
    float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
    float dist=1.-exp(-distFromFocus*.021);
    float farPlane=1.-smoothstep(450.,800.,depth);
    vec3 hue=mix(vec3(.351,.639,.968),vec3(.821,.387,.547),venue.w);
    vec3 sheet=mix(vec3(luma),col,.84+.07*venue.w-.048*venue.x);
    sheet*=mix(.99,.862,smoothstep(.48,1.03,luma));
    sheet=mix(sheet,hue,(.24+.223*venue.x)*farPlane*dist);
    sheet+=mix(vec3(.004,.011,.023),vec3(.014,.007,.023),venue.w);
    vec3 ink=mix(vec3(luma),col,1.102)*1.086;
    col=mix(sheet,ink,focus);
    // The nearer surface owns an overlap. A single, tinted ink pass avoids
    // outlining a profile three times (grazing normal, depth and coverage).
    if(focus>.001){
      float part=floor(tag*64.+.5);
      bool skin=part==1.;
      bool hair=part==2.;
      float nearShot=1.-smoothstep(1.6,8.,depth);
      float brush=skin ? .71 : (hair ? 1.14 : .97);
      vec2 radius=vec2(brush*(.88+.68*nearShot))/uResolution;
      float edge=0., overlap=0.;
      float gap=clamp(.024*depth,.058,.28);
      for(int i=0;i<12;i++){
        float theta=float(i)*.52359878;
        vec2 tap=vUv+radius*vec2(cos(theta),sin(theta));
        float paper=smoothstep(.06,.804,texture2D(tColor,tap).a);
        edge+=paper;
        float level=linearViewDepth(tap)-depth;
        overlap+=(1.-paper)*smoothstep(gap,gap*1.84,level);
      }
      float coverage=smoothstep(.27,4.38,edge);
      float seam=smoothstep(.91,4.29,overlap);
      vec3 tint=skin ? ink*vec3(.39,.155,.134) : ink*(hair ? .22 : .31);
      float pressure=skin ? .51 : (hair ? .79 : .69);
      float strength=pressure*(.69+.31*nearShot)*max(coverage,.87*seam);
      col=mix(col,tint,strength*focus);
    }

    if(pbStrength>.001){
      float front=texture2D(pbDepth,vUv).x;
      float base=texture2D(tDepth,vUv).x;
      if(front<base && front<1.){
        vec4 ink=texture2D(pbInk,vUv);
        vec3 reveal=ink.rgb;
        float light=dot(reveal,vec3(.26,.62,.12));
        vec2 stroke=vec2(2.15)/uResolution;
        float outline=0.;
        for(int i=0;i<6;i++){
          float angle=float(i)*1.047198;
          float neighbor=texture2D(pbDepth,vUv+vec2(cos(angle),sin(angle))*stroke).r;
          outline=max(outline,step(.999995,neighbor));
        }
        vec3 air=mix(vec3(.066,.291,.457),vec3(.346,1.42,1.31),light);
        vec3 tint=mix(air,reveal,.64*pbRecorded)+vec3(.028,.189,.242);
        vec3 edge=vec3(.36,1.92,1.96);
        vec3 echo=mix(tint,edge,.82*outline);
        float density=mix(.57,.82,outline)*(1.-.71*focus);
        // The detached actor writes body below .06, shoe .35, badge 1.
        float shoe=step(.21,ink.a)*pbRecorded;
        echo=mix(echo,reveal,shoe*(.939-.287*outline));
        density+=shoe*.14*(1.-focus);
        if(ink.a>.7){
          echo=reveal;
          density=1.-focus;
        }
        col=mix(col,echo,density*pbStrength);
      }
    }
    // Darken just the frame corners.
    float vig = 1.0 - smoothstep(0.46, 0.94, edgeDist) * uVignette;
    col *= vig;

    col = splitLine(col, vUv, focus);
    if (uPortrait && splitEdge < 6.) {
      col = mix(vec3(.015, .034, .084), vec3(1., .83, .33), 1. - smoothstep(.8, 1.9, abs(splitEdge - 3.)));
    }
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const createCinematicPostFx = (
  width: number,
  height: number,
  venue: THREE.Vector4,
): CinematicPostFxHandle => {
  const safeW = Math.max(1, Math.floor(width));
  const safeH = Math.max(1, Math.floor(height));

  const depthTexture = new THREE.DepthTexture(safeW, safeH);
  // Share the existing depth attachment with the runner silhouette mask.
  depthTexture.format = THREE.DepthStencilFormat;
  depthTexture.type = THREE.UnsignedInt248Type;

  const sceneTarget = new THREE.WebGLRenderTarget(safeW, safeH, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    stencilBuffer: true,
    depthTexture,
  });

  const material = new THREE.ShaderMaterial({
    vertexShader: POST_VERT,
    fragmentShader: POST_FRAG,
    uniforms: {
      venue: { value: venue },
      pbStrength: { value: 0 },
      pbRecorded: { value: 0 },
      pbDepth: { value: null },
      pbInk: { value: null },
      tColor: { value: sceneTarget.texture },
      tDepth: { value: depthTexture },
      uResolution: { value: new THREE.Vector2(safeW, safeH) },
      uCameraNear: { value: 0.15 },
      uCameraFar: { value: 2000 },
      uFocusDist: { value: 3.6 },
      uDofStrength: { value: 0.002 },
      uShowcase: { value: false },
      uMotionBlur: { value: 0.0 },
      uVignette: { value: 0.14 },
      uTime: { value: 0.0 },
      uPortrait: { value: false },
      uStations: { value: new THREE.Vector4(-1, 0, 0, 0) },
    },
    depthTest: false,
    depthWrite: false,
  });

  const quadGeo = new THREE.PlaneGeometry(2, 2);
  const quadMesh = new THREE.Mesh(quadGeo, material);
  quadMesh.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quadMesh);
  const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  return {
    sceneTarget,
    material,
    quadScene,
    quadCamera,
    renderSceneAndFx(renderer, scene, camera, outTarget, params) {
      renderer.setRenderTarget(sceneTarget);
      renderer.clear();
      renderer.render(scene, camera);

      material.uniforms.tColor!.value = sceneTarget.texture;
      material.uniforms.tDepth!.value = sceneTarget.depthTexture;
      material.uniforms.uCameraNear!.value = camera.near;
      material.uniforms.uCameraFar!.value = camera.far;
      material.uniforms.uFocusDist!.value = params.focusDist;
      material.uniforms.uDofStrength!.value = params.dofStrength;
      material.uniforms.uShowcase!.value = params.showcase;
      material.uniforms.uMotionBlur!.value = params.motionBlur;
      material.uniforms.uVignette!.value = params.vignette;
      material.uniforms.uTime!.value = params.elapsedSec;

      const stations = material.uniforms.uStations!.value as THREE.Vector4;
      if (params.stations) stations.copy(params.stations);
      else stations.x = -1;
      material.uniforms.uPortrait!.value = !!params.portrait;
      renderer.setRenderTarget(outTarget);
      const clear = renderer.autoClear;
      if (params.portrait) renderer.autoClear = false;
      try {
        renderer.render(quadScene, quadCamera);
      } finally {
        renderer.autoClear = clear;
      }
    },
    resize(w, h) {
      const rw = Math.max(1, Math.floor(w));
      const rh = Math.max(1, Math.floor(h));
      sceneTarget.setSize(rw, rh);
      material.uniforms.uResolution!.value.set(rw, rh);
    },
    dispose() {
      sceneTarget.dispose();
      depthTexture.dispose();
      quadGeo.dispose();
      material.dispose();
    },
  };
};
