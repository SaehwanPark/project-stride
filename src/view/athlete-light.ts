import { portrait } from './isol-light';

// sky = forest cover, coast, backlight, harbor. Keep the face terminator in
// head space and the ponytail sheen in bind space as the runner turns.
export const palette = /* glsl */ `
  float eye=clamp(dot(n,view),0.,1.);
  float distanceFade=smoothstep(1.6,8.,distance(cameraPosition,vWorld));
  float contour=0.;
  float nl=dot(n,sun);
  float side=dot(n,rim);
  float north=clamp(.58+.42*n.y,0.,1.);
  float key=smoothstep(.074,.155,nl);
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
  #endif
  #ifdef ISOL_FACE
    ${portrait}
  #elif defined(FACE)
    // Project a continuous cheek plane across eye/lip topology in bind space.
    vec2 p=(vLocal.xy-vec2(0.,1.49))/vec2(cheeks,.108);
    vec3 light=normalize(vKey);
    float depth=smoothstep(.016,.093,vLocal.z);
    vec3 plane=normalize(vec3(p.x*.88,p.y*.72,mix(.29,1.,depth)));
    float turn=dot(plane,light);
    float cheek=smoothstep(-.19,.07,turn);
    float jaw=(1.-smoothstep(-.91,-.65,p.y))*(1.-smoothstep(.15,.65,turn));
    float brow=smoothstep(.23,.46,p.y+.023*sin(8.*p.x));
    vec2 tip=p-vec2(-.05*light.x,-.32-.042*light.y);
    float nose=(1.-smoothstep(.032,.082,length(tip*vec2(1.,1.6))))*depth;
    float mask=max(1.-cheek,max(.63*brow+.28*jaw,.69*nose));
    vec3 bright=mix(fill,vec3(1.124,1.056,1.038),.52);
    vec3 cool=vec3(1.,.686,.738)+vec3(.052,-.016,-.034)*sky.w+vec3(-.067,.012,.075)*sky.x;
    shade=base*mix(bright,cool,mask);
    shade+=.08*silhouette*line;
    ink=vec3(.24,.083,.063);
    contour=.28*(1.-smoothstep(.01,.112,eye))*(1.-smoothstep(.055,.104,vLocal.z));
  #endif
  #ifdef SKIN
    // A broad half-light, filtered across a pixel, follows the bend.
    float penumbra=.16+min(.17,.5*fwidth(nl));
    key=smoothstep(.035-penumbra,.035+penumbra,nl);
    vec3 cool=vec3(.955,.748,.758)+.14*(shadow-.44);
    shade=base*mix(cool,fill,key)*(.938+.116*north+.044*highlight);
    shade+=.142*silhouette*line;
    ink=base*vec3(.36,.18,.17);
    contour=.34*(1.-smoothstep(.008,.105,eye));
  #endif
  #ifdef HAIR
    float tail=1.-smoothstep(-.179,-.082,vLocal.z);
    float inc=smoothstep(.05,.44,eye+.37*nl+.26*n.y);
    float fluid=smoothstep(.346,.82,north+.37*nl);
    vec3 blue=mix(vec3(.638,.661,.948),vec3(.847,.612,.856),sky.w);
    float comb=vUv.x*14.7+vUv.y*.818;
    float pixels=max(length(dFdx(vLocal)),length(dFdy(vLocal)));
    float detail=1.-smoothstep(.0021,.0096,pixels);
    float fiber=(1.-smoothstep(.312,2.525,fwidth(comb)))*(.075*cos(comb)+.033*cos(comb*2.71));
    shade=base*mix(blue,fill*1.67,.33*key+.163*inc+.245*highlight+.126*fluid+.186*tail);
    shade*=.835+.210*north+.349*tail+detail*fiber;
    shade+=line*silhouette*.195;
    ink=base*.28+.23*binding;
    contour=.62*(1.-smoothstep(.016,.186,eye));
  #endif
  #ifdef GEAR
    shade=base*mix(shadow,fill,key)*(.91+.23*highlight-.131*lower);
    shade+=.045*base*north+silhouette*line*halo;
    ink=.29*base+.27*binding;
    contour=.57*(1.-smoothstep(.019,.152,eye));
  #endif
  #ifdef SHOE
    // Blank margin in the printed upper stores a discrete part index.
    float region=vUv.y<.914 ? 0. : floor(8.*vUv.x+.5);
    #ifdef ISOL_TEMPO
      // The personal colourway leaves all sole landmarks and other shoes intact.
      if(region==4.)base=mix(base,vec3(.013,.66,.68),.84);
      if(region==0.&&base.r>.5)base=mix(base,vec3(1.,.61,.058),.63);
    #endif
    float flexible=float(region==3.||region==4.);
    float trim=float(region==1.||region==5.);
    float rubber=float(region==4.);
    shade=base*mix(shadow,fill,key)*(.95+.164*highlight-.11*lower-.134*rubber+.075*flexible);
    shade+=line*(.065*silhouette+.142*trim*smoothstep(.825,.88,.57*eye+.43*nl));
    contour=.28*(1.-smoothstep(.014,.14,eye));
  #endif
  // The rim follows the course sun. The shoulder and sole get a narrower
  // reflection than skin so they remain distinct when two runners overlap.
  float sunlit=smoothstep(-.086,.025,side);
  float horizon=smoothstep(.23,.85,1.-eye);
  float luster=max(.0,dot(n,normalize(view+.88*rim)));
  vec3 ambience=mix(vec3(.34,.724,1.15),vec3(1.26,.544,.323),sky.w);
  vec3 glimmer=mix(vec3(.897,.93,1.),vec3(1.52,.86,.52),sky.w);
  float foil=smoothstep(.915,.951,luster);
  float hem=1.-smoothstep(.043,.145,abs(vLocal.y-1.31));
  #if defined(FACE) && !defined(ISOL_FACE)
    shade+=vec3(.04,.043,.06)*depth;
    shade+=glimmer*(.075*silhouette+.087*foil);
  #endif
  #ifdef HAIR
    // Brush marks in head space, each with its own lean and taper.
    vec2 p=vLocal.xy-vec2(0.,1.59);
    float sweep=0.;
    sweep=max(sweep,0.359*gouache(p,vec2(-0.067,0.006),vec2(0.008,0.024),0.007));
    sweep=max(sweep,0.558*gouache(p,vec2(-0.061,0.005),vec2(0.006,0.032),0.003));
    sweep=max(sweep,0.391*gouache(p,vec2(-0.044,0.01),vec2(0.011,0.02),0.006));
    sweep=max(sweep,0.496*gouache(p,vec2(-0.04,0.014),vec2(0.01,0.012),0.002));
    sweep=max(sweep,0.784*gouache(p,vec2(-0.031,0.012),vec2(0.008,0.019),0.004));
    sweep=max(sweep,0.439*gouache(p,vec2(-0.022,0.016),vec2(0.004,0.011),0.0019));
    sweep=max(sweep,0.538*gouache(p,vec2(0.002,0.013),vec2(0.004,0.017),0.0024));
    sweep=max(sweep,0.328*gouache(p,vec2(0.007,0.016),vec2(0.004,0.011),0.0021));
    sweep=max(sweep,0.418*gouache(p,vec2(0.042,0.011),vec2(-0.005,0.018),0.005));
    sweep=max(sweep,0.236*gouache(p,vec2(0.054,0.008),vec2(-0.005,0.012),0.0029));
    float head=smoothstep(.008,.092,vLocal.z);
    float edge=1.-smoothstep(.006,.039,abs(vLocal.z+.351+.073*n.y+.021*vUv.x));
    float ridge=pow(clamp(dot(n,normalize(view+.62*rim)),0.,1.),5.);
    float lock=smoothstep(.127,.795,abs(vUv.y)+fiber);
    float flare=detail*sweep*head*(.638+.362*inc);
    vec3 hue=sqrt(max(base,vec3(.001)));
    vec3 stain=.135*ambience+min(hue,vec3(.61))*.976+.086*clasp;
    #ifdef ISOL_HAIR
      // Wider cool band across the fringe. A bright rim on every thin tip
      // would merge the open slits into one washed-out patch from behind.
      vec3 silver=vec3(.44,.55,.88);
      shade=mix(shade,base*vec3(.92,1.07,1.28),.31);
      shade+=silver*(.26*flare+.069*tail*edge*lock+.044*ridge*fluid+.062*horizon*sunlit);
    #else
    shade+=stain*(.758*flare+.166*tail*edge*lock);
    shade+=glimmer*(.057*ridge*fluid+.194*horizon*sunlit+.063*flare);
    #endif
    // Keep the reflection behind the jaw, even when a runner looks back.
    float turnUnder=(1.-smoothstep(-.074,.012,vLocal.z))*(1.-smoothstep(1.384,1.51,vLocal.y));
    shade+=mix(hue,clasp,.22)*nape*turnUnder*(.058+.109*horizon+.073*sunlit);
  #endif
  #ifdef GEAR
    shade=shade*(1.164+.157*key+.142*hem)+.127*base*(1.-key);
    shade+=mix(ambience,clasp,.33)*horizon*sunlit*.13;
    shade+=.059*cloth*(1.-key)*sqrt(base);
    shade+=glimmer*(.034*foil+hem*.062*sunlit);
    #ifdef VENT
      // glTF V runs from seam (1) to the lined tip (0).
      float blur=min(.18,.5*fwidth(vUv.y));
      float edge=1.-smoothstep(.068-blur,.18+blur,vUv.y);
      float fold=smoothstep(.63,.96,vUv.y);
      shade*=1.-piping*fold*.28;
      shade+=piping*edge*(.061+.097*silhouette+.072*sunlit)*mix(sqrt(base),clasp,.31);
    #endif
  #endif
  #ifdef SHOE
    shade+=base*.39+ambience*(.117*foil+.092*silhouette);
  #endif
  #if !defined(DETAIL) && !defined(ISOL_FACE)
    shade+=ambience*horizon*.027+glimmer*sunlit*.116*horizon;
  #endif
  shade=mix(shade,ink,contour*(1.-.38*distanceFade));
`;
