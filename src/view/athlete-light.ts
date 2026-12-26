// sky = forest cover, coast, backlight, harbor. Keep the face terminator in
// head space and the ponytail sheen in bind space as the runner turns.
export const palette = /* glsl */ `
  float eye=clamp(dot(n,view),0.,1.);
  float contour=(1.-smoothstep(.025,.172,eye));
  float nl=dot(n,sun);
  float side=dot(n,rim);
  float north=clamp(.58+.42*n.y,0.,1.);
  float key=smoothstep(-.05,.031,nl);
  float highlight=smoothstep(.61,.691,nl*.71+eye*.29);
  float silhouette=smoothstep(.358,.56,side)*(1.-smoothstep(.23,.41,eye));
  float lower=(1.-smoothstep(-.66,-.59,nl));
  vec3 ink=vec3(.014,.012,.042);
  vec3 shadow=vec3(.463,.49,.69)+vec3(-.079,.039,.038)*sky.x+vec3(.082,.002,.029)*sky.w;
  vec3 fill=vec3(1.058,1.052,1.077)+vec3(.059,.088,.112)*sky.y-vec3(.23,.12,.071)*sky.x
            +vec3(.23,-.004,-.216)*sky.w;
  vec3 line=mix(vec3(.34,.708,.99),vec3(1.,.516,.186),sky.w);
  float halo=.235+.083*sky.z+.135*sky.w;
  vec3 shade=base*mix(shadow,fill,key);
  #ifdef DETAIL
    shade=base*(1.16+.055*sky.z);
    contour=0.;
  #endif
  #ifdef FACE
    vec2 p=vec2(vLocal.x,vLocal.y-1.49);
    vec3 light=normalize(vKey);
    float depth=smoothstep(.009,.081,vLocal.z);
    float brow=smoothstep(.043+.009*sin(p.x*54.),.065,p.y);
    float medial=.53*light.z+.23*light.y+p.x*light.x*6.75+p.y*1.72;
    float plane=smoothstep(-.30,-.245,medial-(1.-depth)*.19);
    float blush=1.-smoothstep(.024,.068,abs(p.x+.021*light.x));
    vec3 bright=mix(fill,vec3(1.146,1.083,1.044),.48);
    vec3 cool=vec3(1.,.716,.741)+vec3(.052,-.016,-.034)*sky.w+vec3(-.067,.012,.075)*sky.x;
    shade=base*mix(cool,bright,(.87+.13*blush)*plane-.24*brow);
    shade+=.11*silhouette*line;
    ink=vec3(.218,.071,.041);
    contour*=1.-smoothstep(.055,.104,vLocal.z);
  #endif
  #ifdef SKIN
    vec3 cool=vec3(.921,.602,.607)+.16*(shadow-.44);
    shade=base*mix(cool,fill,key)*(.938+.116*north+.044*highlight);
    shade+=.142*silhouette*line;
    ink=vec3(.131,.037,.048);
  #endif
  #ifdef HAIR
    float tail=1.-smoothstep(-.185,-.084,vLocal.z);
    float band=vLocal.y-1.573+.014*vKey.x+.003*cos(vLocal.x*166.);
    float flare=abs(band-.025);
    float sweep=vLocal.z+.283+.13*vLocal.x+.046*nl;
    float field=mix(1.-smoothstep(.006,.014,flare),1.-smoothstep(.011,.034,abs(sweep)),tail);
    float root=1.-smoothstep(.035,.093,abs(vLocal.y-1.597));
    float raised=mix(.64*root+.29*north,.94,tail);
    vec3 night=vec3(.773,.866,1.09)+vec3(.273,.034,.231)*sky.w;
    shade=base*mix(mix(shadow,night,raised),fill*1.352,key);
    shade+=base*(.48*highlight+.691*field+.74*tail+.28*root);
    shade+=line*(silhouette*halo+.027*highlight+.047*tail*north);
    ink=base*.129;
  #endif
  #ifdef GEAR
    shade=base*mix(shadow,fill,key)*(.91+.23*highlight-.131*lower);
    shade+=.045*base*north+silhouette*line*halo;
    ink=base*.185;
  #endif
  #ifdef SHOE
    // Blank margin in the printed upper stores a discrete part index.
    float region=vUv.y<.914 ? 0. : floor(8.*vUv.x+.5);
    float flexible=float(region==3.||region==4.);
    float trim=float(region==1.||region==5.);
    float rubber=float(region==4.);
    shade=base*mix(shadow,fill,key)*(.95+.164*highlight-.11*lower-.134*rubber+.075*flexible);
    shade+=line*(.065*silhouette+.142*trim*smoothstep(.825,.88,.57*eye+.43*nl));
    contour*=.42;
  #endif
  shade=mix(shade,ink,.838*contour);
`;
