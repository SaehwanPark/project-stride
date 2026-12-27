import * as THREE from 'three';

// Only the live skinned athletes occlude these two lobes of sky light. The
// track receives their sun shadows separately. A PB has its own ink pass.
export const FIGURE_LAYER = 6;
export type FigureLight = ReturnType<typeof createFigureLight>;
const skyProjection = () => {
  const camera = new THREE.OrthographicCamera(-3.27, 3.27, 3.27, -3.27, 0.1, 12.1);
  const resolution = 1152;
  camera.layers.set(FIGURE_LAYER);
  const map = new THREE.WebGLRenderTarget(resolution, resolution, {
    format: THREE.RedFormat,
    depthTexture: new THREE.DepthTexture(resolution, resolution, THREE.UnsignedIntType),
  });
  const clip = new THREE.Matrix4();
  return {
    clip,
    map,
    from(renderer: THREE.WebGLRenderer, scene: THREE.Scene, at: THREE.Vector3, ray: THREE.Vector3) {
      camera.position.copy(at).addScaledVector(ray.normalize(), 6.1);
      camera.lookAt(at);
      camera.updateMatrixWorld();
      renderer.setRenderTarget(map);
      renderer.clear();
      renderer.render(scene, camera);
      clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    },
  };
};

export const createFigureLight = () => {
  const key = skyProjection(),
    fill = skyProjection();
  const matte = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const ray = new THREE.Vector3(),
    center = new THREE.Vector3();
  return {
    uniforms: {
      brightSide: { value: key.map.depthTexture },
      coolSide: { value: fill.map.depthTexture },
      toBright: { value: key.clip },
      toCool: { value: fill.clip },
    },
    update(
      renderer: THREE.WebGLRenderer,
      scene: THREE.Scene,
      at: THREE.Vector3Like,
      dir: THREE.Vector3,
    ) {
      const prior = scene.overrideMaterial,
        bg = scene.background,
        shadow = renderer.shadowMap.autoUpdate,
        target = renderer.getRenderTarget();
      try {
        scene.background = null;
        scene.overrideMaterial = matte;
        renderer.shadowMap.autoUpdate = false;
        center.set(at.x, at.y + 0.91, at.z);
        key.from(renderer, scene, center, ray.set(dir.x, dir.y + 0.66, dir.z));
        fill.from(
          renderer,
          scene,
          center,
          ray.set(-dir.x - 0.24 * dir.z, 1.302, -dir.z + 0.24 * dir.x),
        );
      } finally {
        scene.background = bg;
        scene.overrideMaterial = prior;
        renderer.shadowMap.autoUpdate = shadow;
        renderer.setRenderTarget(target);
      }
    },
    dispose() {
      matte.dispose();
      key.map.dispose();
      fill.map.dispose();
    },
  };
};

// The map covers 12 metres along the ray. Shift by 5.1 mm at the receiver,
// then soften the depth comparison across the penumbra of a lock of hair.
export const figureShading = /* glsl */ `
  uniform mat4 toBright;
  uniform mat4 toCool;
  uniform sampler2D brightSide;
  uniform sampler2D coolSide;
  float overlap(sampler2D layer, mat4 projection,vec3 position){
    vec3 point=(projection*vec4(position,1.)).xyz*.5+.5;
    float bound=max(abs(point.x-.5),abs(point.y-.5));
    if(bound>.495||abs(point.z-.5)>.5)return 0.;
    vec2 dims=vec2(textureSize(layer,0));
    vec2 center=point.xy*dims;
    float diff=0.,scale=0.;
    for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){
      vec2 p=floor(center)+vec2(x,y)+.5;
      float k=pow(max(0.,1.-length(p-center)*.393),1.57);
      float depth=point.z-texture2D(layer,p/dims).r;
      diff+=k*smoothstep(.00047,.00187,depth);
      scale+=k;
    }
    return smoothstep(.104,.959,diff/scale)*(1.-smoothstep(.363,.494,bound));
  }
`;

// Preserve eye and lip line work. The strongest tint is reserved for folds
// that are sheltered from both sides, even on a turn into the sunset.
export const figureTint = /* glsl */ `
    vec3 probe=vWorld+.0051*n;
    float direction=overlap(brightSide,toBright,probe);
    float reflected=overlap(coolSide,toCool,probe);
    float inShade=direction*reflected;
    float halfShade=.61*direction+.39*reflected;
    float level=.46*halfShade+.54*inShade;
    #ifdef ISOL_FACE
      // Only the fringe contact turns warm. The centre is deliberately open.
      float underBangs=smoothstep(1.476,1.532,vLocal.y);
      shade*=mix(vec3(1.),vec3(.98,.786,.81),level*underBangs);
    #elif defined(FACE)
      float lips=1.-smoothstep(.052,.109,length((vLocal.xy-vec2(0.,1.454))*vec2(.93,1.)));
      shade*=mix(vec3(1.),vec3(.851,.499,.524),level*(1.-.78*lips));
    #elif defined(SKIN)
      shade*=mix(vec3(1.),vec3(.812,.684,.753),smoothstep(.04,1.,level));
      shade+=.025*ambience*reflected*(1.-direction)*horizon;
    #elif defined(HAIR)
      shade*=mix(vec3(1.),vec3(.615,.647,.886),level);
    #else
      shade*=mix(vec3(1.),vec3(.393,.511,.761),level);
      shade+=.033*base*glimmer*reflected*(1.-direction);
    #endif
`;
