// Keep the face terminator in head space so lighting cannot flip at the nose.
export const palette = /* glsl */ `
  float nl = dot(n,sun);
  float outer = max(0., dot(n,view));
  float penumbra = 1.-smoothstep(.035,.19,outer);
  float glint = smoothstep(.23,.64,dot(n,rim))*(1.-smoothstep(.21,.48,outer));
  float light = smoothstep(-.09,.012,nl);
  vec3 shade = base * mix(vec3(.45,.5,.68),vec3(1.15,1.127,1.06),light);
  vec3 ink = vec3(.015,.013,.033);
  #ifdef DETAIL
    shade = base*1.15;
    penumbra=0.;
  #else
    shade+=glint*vec3(.135,.238,.32);
  #endif
  #ifdef SKIN
    shade = base*mix(vec3(.96,.661,.632),vec3(1.13,1.094,1.062),light);
    shade *= .97+.077*nl;
    ink=vec3(.14,.034,.05);
  #endif
  #ifdef FACE
    vec3 key=normalize(vKey);
    vec2 p=vec2(vLocal.x,vLocal.y-1.49);
    float depth=smoothstep(.009,.081,vLocal.z);
    float brow=smoothstep(.045+.011*sin(p.x*54.),.067,p.y);
    float contour=abs(p.x+.025*key.x);
    float medial = .62*key.z + .21*key.y + p.x*key.x*6.07 + p.y*1.95;
    float face = smoothstep(-.328,-.286,medial-(1.-depth)*.17);
    float cheek=mix(.89,1.,(1.-smoothstep(.034,.07,contour)));
    shade=base*mix(vec3(.997,.756,.731),vec3(1.112,1.071,1.029),face*cheek-.2*brow);
    ink=vec3(.24,.057,.044);
    penumbra *= 1. - smoothstep(.065,.108,vLocal.z);
    shade += vec3(.093,.056,.032)*glint;
  #endif
  #ifdef HAIR
    shade=base*mix(vec3(.585,.56,.71),vec3(1.62,1.67,1.72),light);
    shade+=glint*vec3(.075,.143,.232);
  #endif
  shade=mix(shade,ink,.82*penumbra);
`;
