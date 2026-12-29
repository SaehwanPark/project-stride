"""Separate closed curves per lid. The pale blue lens darkens under the lash."""
from dataclasses import dataclass
from math import cos,pi,sin,sqrt
from contour import skin
from drafting import SIDE,Curve,mix,ease,along,part,surface,stroke


@dataclass
class Look:
  closed: float=0.
  effort: float=0.
  joy: float=0.
  startled: float=0.
  horizontal: float=0.
  below: float=0.
  uneasy: float=0.


# distances from centre line, top, lower rim, width of the rising upper line
LIDS=Curve([
  (9.7,88.3,88.5,.04),
  (11,86.9,89.1,.47),
  (13.2,85.23,90.25,.61),
  (17,83.24,91.18,.97),
  (20.7,82.24,91.2,1.07),
  (24,81.91,90.28,1.18),
  (26.4,81.84,88.99,1.34),
  (29.64,81.96,86.36,1.63),
  (31.7,82.21,82.41,1.04),
])


def edges(a,x):
  top,base,thick=LIDS(x)
  w=max(0.,sin(pi*(x-9.7)/22))
  close=min(1,a.closed+a.joy)
  top+=w*(a.effort*1.53-2.45*a.startled+1.48*a.below+.56*a.uneasy)
  base+=w*(.82*a.startled-.69*a.uneasy-.66*a.effort)
  track=88.38-.208*(x-9.7)+w*(2.9-6.7*a.joy)
  return mix(top,track,close),mix(base,track+.014,close),thick


def lens(s,x,y,lift):
  x=min(x,36)
  u=max(0.,sin(pi*(x-9.7)/22))
  d=skin(x,y)+.128+.84*u*max(.15,1-((y-86.4)/7.49)**2)+lift
  return s*x,y,d


def sclera(a=Look()):
  g=part('03C Whites')
  for side,s in SIDE.items():
    for title,color,low,high,n in [('Porcelain','#FFFDFD',.253,1,8),
                                   ('TopLight','#D8D7DF',0,.261,3)]:
      def row(v):
        points=[]
        for u in along(36):
          x=9.7+22*u
          top,base,_=edges(a,x)
          y=mix(top,base,mix(low,high,v))
          points.append(lens(s,x,y,0))
        return points
      surface(g,title+'.'+side,[row(v) for v in along(n)],color,flip=s<0)


def iris(a=Look()):
  g=part('03D Lagoon')
  for side,s in SIDE.items():
    cx=19.76+s*3.21*a.horizontal
    cy=85.66+2.72*a.below
    k=1-.16*a.startled
    def lens_patch(tag,color,dx,dy,rx,ry,z,lo=-1,hi=1):
      rings=[]
      n=30 if rx>3 else 12
      for v in along(12 if ry>3 else 5):
        row=[]
        for u in along(n):
          t=-cos(pi*(.002+.996*u))
          h=sqrt(1-t*t)
          x=cx+k*(dx+rx*t)
          y=cy+k*(dy+ry*h*mix(lo,hi,v))
          upper,lower,_=edges(a,x)
          q=max(upper+.006,min(lower-.007,y))
          row.append(lens(s,x,q,z))
        rings.append(row)
      surface(g,tag+'.'+side,rings,color,flip=s<0)
    lens_patch('Iris','#142433',0,0,5.98,6.8,.10)
    lens_patch('Water','#124C64',0,.17,5.21,6.11,.196)
    lens_patch('Aurora','#188FA0',0,.6,5.04,5.78,.286,lo=-.06)
    lens_patch('Pool','#4ED6D3',0,1.21,4.21,5,.343,lo=.36)
    lens_patch('Reef','#98F2EA',.76,4.54,1.42,.63,.401)
    lens_patch('Pupil','#082032',0,-.27,2.03,3.15,.462)
    lens_patch('Reflection','#FFFFFF',s*2.01,-1.96,1.23,1.24,.51)
    lens_patch('Glint','#EDFFFF',-s*2.85,2.82,.57,.76,.5)


def lids(a=Look()):
  g=part('03E Upper line')
  for side,s in SIDE.items():
    def line(offset,low):
      row=[]
      for u in along(47):
        x=9.52+22.6*u
        top,base,t=edges(a,x)
        width=t*(1-.4*ease(29,32,x))
        if low:
          width=.315*(1.05-ease(27,12,x))*(1-a.closed*.98)
          y=base-.084+width*offset
        else:
          y=top+.31*width-1.44*width*offset
        row.append(lens(s,x,y,.65))
      return row
    surface(g,'Lid.'+side,[line(q,False) for q in [1,.54,0]],'#201724',flip=s<0)
    surface(g,'Lower.'+side,[line(q,True) for q in [0,1]],'#673F45',flip=s<0)
    def rim(x,y):
      edge=edges(a,x)[0]
      offset=.8*a.closed-.56*a.effort
      y=mix(y,edge-2.25,abs(offset))
      return s*x,y,skin(x,y)+.38
    stroke(g,'Crease.'+side,[(10.3,84.4,.02),(14,80.7,.17),(19.55,78.75,.29),
                              (25,78.4,.18),(29.3,78.9,.01)],rim,'#AC634F',s<0)


def tips(a=Look()):
  g=part('03F Outer corner')
  for side,s in SIDE.items():
    def brush(x,y):
      t=x-31
      return lens(s,x,edges(a,30)[0]+y+.24*a.closed*t,.66)
    stroke(g,'Wing.'+side,[(29.1,.78,.18),(30.21,.24,1.44),(31.75,-.73,.992),
                             (33.4,-1.58,.46),(35,-3.07,.01)],brush,'#201724',s<0)
    stroke(g,'Flick.'+side,[(27.5,-.56,.06),(29,-1.36,.56),(30.6,-2.46,.19),
                              (31.1,-3.37,.02)],brush,'#251A20',s<0)
    def lower(x,y):
      return lens(s,x,edges(a,x)[1]+y*(1-.92*max(a.closed,a.joy)),.56)
    for i,x in enumerate([25,27.4]):
      stroke(g,'Lash%d.'%i+side,[(x-.2,-.18,.05),(x,.08,.27),(x+1,1.01,.03)],
             lower,'#502534',s<0,n=10)


def brows(a=Look()):
  g=part('03G Blue brows')
  for side,s in SIDE.items():
    def point(x,y):
      inward=ease(31,8,x)
      signed=2*inward-1
      y+=3.2*signed*a.effort-4.2*a.startled-2.2*a.joy-3.6*signed*a.uneasy+.79*a.below
      return s*x,y,skin(x,y)+.38
    stroke(g,'Arch.'+side,[(7,77.6,.04),(9,76.7,.71),(13.24,75.2,1.29),
                           (18.1,73.92,1.4),(23.76,73.38,1.09),
                           (29.88,73.46,.58),(33,74.5,.04)],point,'#182F48',s<0)
