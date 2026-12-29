"""08I–J. Keep a fine closed line even seen against the profile of the chin."""
from math import pi,sin
from dataclasses import dataclass
from grid08 import group,fabric,steps,gate,spot,mix
from wedge import surface
from tint08 import cell,rgb,tints


@dataclass(frozen=True)
class Mouth:
  span:float=7.44
  row:float=128.61
  smile:float=-1.17
  slit:float=.024
  drop:float=.0
  teeth:float=.0
  round:float=.0
  twist:float=.0


def limits(m,u):
  x=m.span*u
  y=m.row-u*u*m.smile+m.twist*u
  space=max(.00013,1.-u*u)
  upper=y-m.slit*.374*space**(.433+.079*m.round)
  lower=y+m.slit*.626*space**(.81-.183*m.round)
  return x,upper,lower


def face(m,u,h,d):
  x,a,b=limits(m,u)
  return surface(x,mix(a,b,h),d,m.drop)


def outline(m):
  c=group('I','Rest line')
  opened=gate(m.slit,.031,2.1)
  for rim in (0,1):
    lines=[]
    for s in steps(4):
      edge=[]
      for p in steps(52):
        u=2.*p-1.
        x,a,b=limits(m,u)
        w=(.85+.22*spot(u,.544))*(.48+.52*sin(pi*p)**.38)
        if rim:w*=.87*opened+.21*(1.-opened)
        y=(a,b)[rim]+w*(s-.5)
        edge.append(surface(x,y,.584,m.drop))
      lines.append(edge)
    fabric(c,'Stroke '+str(rim),lines,cell('#5B1D27' if not rim else '#8C3239'))

def inside(m):
  c=group('J','Breath')
  back,lip,deep,tongue=map(rgb,['#63222E','#BB4558','#DC596F','#FF7E90'])
  colours=[]
  shape=[]
  for v in steps(22):
    row=[]
    for p in steps(44):
      u=2.*p-1.
      row.append(face(m,u,v,.338))
      height=gate(v,.25,.78)
      outer=gate(abs(u),.65,1.)
      base=mix(back,lip,height)
      curve=gate(v,.54+.216*u*u,.737+.216*u*u)
      colours.append(mix(base,mix(tongue,deep,outer),curve))
    shape.append(row)
  inner=fabric(c,'Open',shape,cell('#F4647D','#B53358','wash'))
  tints(inner,colours,[p*.86 for p in colours])
  depth=max(.0001,m.teeth)
  teeth=[]
  for q in steps(5):
    row=[]
    for p in steps(42):
      u=2.*p-1.
      row.append(face(m,u,q*depth*(.69+.21*u*u),.463))
    teeth.append(row)
  fabric(c,'Enamel',teeth,cell('#FFEBE6','#F7D3D5'))
