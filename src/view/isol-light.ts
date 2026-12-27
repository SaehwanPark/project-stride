// Head-local lighting for the transferred normal field. Keep the mouth and
// eyes on their own materials. No second specular spot on the bridge.
export const portrait = /* glsl */ `
  // Transferred normals turn with Head, independent of jaw and eyelid loops.
  float edgeWidth=clamp(.72*fwidth(nl),.06,.22);
  float brightSideOfFace=smoothstep(-.31-edgeWidth,-.31+edgeWidth,nl);
  float brow=smoothstep(1.509,1.574,vLocal.y);
  float chin=(1.-smoothstep(1.39,1.422,vLocal.y))*(1.-smoothstep(.026,.092,vLocal.z));
  float turnedAway=1.-smoothstep(-.89,-.28,normalize(vKey).z);
  float eclipse=max(.52*brow+.4*chin,(1.-brightSideOfFace)*(.78-.44*turnedAway));
  vec3 peach=mix(vec3(1.08,1.011,1.017),fill,.15);
  vec3 rose=vec3(.982,.682,.749)+.034*sky.x*vec3(-1.,0.,1.);
  shade=base*mix(peach,rose,eclipse);

`;
