"""Rounded salmon barrette on the left temple, bent to follow the swept locks."""
from math import sin,cos,pi
from drafting import part,surface,outline,pigment,Curve,along


def clip():
  g=part('03T Barrette')
  path=Curve([
    (0,28.2,61.4,46.8,1.29),(.18,30.17,60.15,44.5,1.21),(.44,36.24,57.89,40.1,1.08),
    (.7,41.8,55.7,34.42,.86),(1,46.23,53,27.41,.62)])
  def rim(t,y,h):
    x,v,d,angle=path(t)
    ax=cos(angle)*.86+.2
    az=sin(angle)*.89+.07
    mount=h+2.39+1.43*sin(pi*t)**2
    return x+ax*mount,v+y-.08*h,d+az*mount
  def band(t):
    width=max(.06,min(1,sin(.5*pi*min(1,t*15)),sin(.5*pi*min(1,(1-t)*15))))**.55
    def rounded(v):
      return (1 if v>0 else -1)*abs(v)**.59
    return [rim(t,-3.02*rounded(sin(q*pi/12))*width,1.48*rounded(cos(q*pi/12))*width-5.45*max(0,-cos(q*pi/12))**3*width)
            for q in range(24)]
  clip=surface(g,'Pin',[band(t) for t in along(44)],pigment('#FF8771','#CC4B50'),
               True,True)
  outline(g,clip,.42,'#531C32')
  for i,(color,amount,low,hi) in enumerate([('#923B39',.25,.22,.89),
                                            ('#FFD5AF',-1.86,.16,.82)]):
    rows=[]
    for v in [0,1]:
      row=[]
      for t in along(20):
        w=(.24 if i==0 else .32)*sin(.007+3.13*t)**.51
        row.append(rim(low+t*(hi-low),amount+(2*v-1)*w,1.61-i*.11))
      rows.append(row)
    surface(g,'Enamel%d'%i,rows,color)
