"""Small surfaces on the head. The tragus remains visible below the tucked fringe."""
from math import pi,sin,cos
from drafting import SIDE,Curve,along,ease,mix,outline,oval,part,pigment,surface,stroke
from contour import skin


def ear(s,u,v,r):
  return (s*(40-.41*u+r-.062*v),91.1+v,-8.45+u+.13*v+.35*r)


def ears():
  g=part('03B Helix')
  paper=pigment('#FFCCA8','#DA8869')
  for side,s in SIDE.items():
    def ring(radius,lift):
      pts=[]
      for k in range(48):
        a=2*pi*k/48
        v=radius*13.1*sin(a)
        u=radius*(8.05-.121*v)*cos(a)
        pts.append(ear(s,u,v,lift))
      return pts
    rows=[ring(r,z) for r,z in [(1.02,-3.4),(1.03,-.4),(.98,1.9),(.82,2.64),
                                 (.62,2.2),(.45,1.26),(.27,1.02),(.02,.95)]]
    shell=surface(g,'Pinna.'+side,rows,paper,True,True,flip=s>0)
    outline(g,shell,.39,'#562F32')
    # Upper fold and concha. Leave a gap where the lobe meets the neck.
    rows=[]
    for f in [0,.2,.8,1]:
      row=[]
      for t in along(27):
        a=pi*(-.46+1.29*t)
        w=(.89+1.17*sin(t*pi)**.6)*f
        u=(5.17-w)*cos(a)
        v=-(8.5-w)*sin(a)
        row.append(ear(s,u,v,2.42+.15*sin(t*pi)))
      rows.append(row)
    surface(g,'Fossa.'+side,rows,'#A34C42',flip=s<0)
    def fold(label,rows,z,col):
      stroke(g,label+'.'+side,rows,lambda x,y:ear(s,-x,y,z),col,s<0)
    fold('Bowl',[(-1.6,5.7,.1),(.64,3,1.28),(.7,1,1.64),
                 (-.9,-1.4,1.38),(-1.8,-4,.03)],3.02,'#99463B')
    fold('Crus',[(.1,-5,.1),(1.8,-2.9,.54),(2.6,.48,.71),
                 (1.8,3,.13)],2.93,'#DC775D')
    fold('Tragus',[(-4.7,-5,.1),(-3.1,-2.9,.52),(-2.9,1.35,1.21),
                   (-3.8,4.9,.41),(-4.2,6.1,.07)],3.38,'#FFCEAA')
    fold('Lobe',[(-4,6,.06),(-2.5,8,.43),(-.7,8.3,.33),(1.6,6,.06)],
         3.1,'#E58C70')


def bridge():
  g=part('03H Profile')
  def ink(x,y):
    return (x,y,skin(x,y)+.42)
  stroke(g,'Bridge',[(-.32,94.7,.02),(-.55,98.2,.38),(-.51,101.8,.62),
                     (-.16,104.1,.28),(.17,105.43,.02)],ink,'#AB644A',n=23)
  stroke(g,'Plane',[(.14,97.4,.02),(.54,99.9,.47),(.42,101.7,.25),(.24,103.4,.01)],
         ink,'#FFF0D5',n=20)
  stroke(g,'Notch',[(1.65,105.7,.03),(2.16,105.27,.22),(2.91,105.22,.04)],
         ink,'#8B4D3E',n=9)
