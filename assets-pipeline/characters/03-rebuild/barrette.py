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


def tie():
  from mathutils import Vector
  from drafting import oval
  g=part('03U Tie')
  hub=Vector((17.72,113.5,-50.4))
  axis=Vector((.7,.42,-.7)).normalized()
  u=axis.cross(Vector((0,1,0))).normalized()
  v=axis.cross(u).normalized()
  oval(g,'Core',hub,(9,9.34,10.27),pigment('#142E46','#0F1D31'))
  for index in range(2):
    center=hub+(index*3.56-1.6)*axis
    rows=[]
    for k in range(17):
      a=2*pi*k/16
      row=[]
      for j in range(36):
        angle=2*pi*j/36
        radial=u*cos(angle)+v*sin(angle)
        p=center+radial*(9.66+2.49*cos(a))+axis*(2.11*sin(a)+.84*sin(angle))
        row.append(p)
      rows.append(row)
    band=surface(g,'Coil%d'%index,rows,pigment('#16647F','#133356'),True)
    outline(g,band,.38,'#10223B')
