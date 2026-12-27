import * as THREE from 'three';

// Use the same physical range for the wide race lens, aerial pan and mirrored camera.
// Keep the upper floors saturated as the sea mist rolls in along the quay.
export function seaMist(town: THREE.Group) {
  town.traverse((part) => {
    if (!(part instanceof THREE.Mesh) || !(part.material instanceof THREE.MeshBasicMaterial))
      return;
    const mat = part.material;
    mat.fog = false;
    const coat = mat.onBeforeCompile.bind(mat);
    const old = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => old + '-sea-mist';
    mat.onBeforeCompile = (shader, renderer) => {
      coat(shader, renderer);
      shader.vertexShader =
        'varying vec3 vHarbor;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
       #include <project_vertex>
       vec4 local=vec4(transformed,1.);
       #ifdef USE_INSTANCING
         local=instanceMatrix*local;
       #endif
       vHarbor=(modelMatrix*local).xyz;
     `,
        );
      shader.fragmentShader =
        'varying vec3 vHarbor;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
       vec3 ray=vHarbor-cameraPosition;
       float d=length(ray);
       float west=pow(clamp(dot(ray.xz,vec2(-.995,-.0995))/max(d,1.),0.,1.),7.);
       float coast=exp(-max(vHarbor.y,0.)*.037);
       float haze=1.-exp(-max(d-78.,0.)*(.000933+.000295*coast));
       vec3 tint=mix(vec3(.825,.318,.348),vec3(1.,.526,.271),west);
       outgoingLight=mix(outgoingLight,tint,clamp(haze+.061*west,0.,.787));
       #include <opaque_fragment>
     `,
        );
    };
  });
}
