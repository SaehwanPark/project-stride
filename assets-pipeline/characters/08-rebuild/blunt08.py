"""08O and P. The short fringe just skims the inside of the eyebrows."""
from math import sin,pi,cos
from grid08 import BOTH,group,mix,gate,steps,fabric
from tint08 import cell
from bob08 import bell
from silk08 import panel,stripe,crest


def bang(a,b,edge,index,j):
  def warp(r):
    return mix(a,b,r)

  def length(r):
    return edge+.777*sin(pi*r)-(.21+.51*index)*r+.45*j

  def at(r,t,offset):
    h=length(r)
    tail=gate(t,h-9.4,h)
    curl=gate(t,h-4.,h)
    angle=warp(r)+(.072+.017*index)*sin(pi*gate(t,10.,h))-.023*tail
    angle*=gate(t,-36.,24.)*.238+.762
    z=crest(r,t)+offset+.623+1.74*index*.21-6.81*curl
    return bell(j*angle,t,z)

  return warp,length,at


def blocks():
  yield 'C',1,-.126,.153,83.47,0
  for k,j in BOTH:
    yield k+'0',j,.124 if j<0 else .15,.296,82.32,1
    yield k+'1',j,.287,.467,80.94,2
    yield k+'2',j,.453,.698,79.39,3


def fringe():
  c=group('O','Blunt fringe')
  for label,j,a,b,h,i in blocks():
    u,height,at=bang(a,b,h,i,j)
    name='Fringe '+label
    panel(c,name,j,i,height,at,row08='front',side08=label[0])
    under=[]
    for f in steps(5):
      lip=[]
      for s in steps(15):
        t=height(s)
        x,y,d=at(s,t,-9.43*f)
        lip.append((x,y+.92*sin(pi*f)-1.21*f,d))
      under.append(lip)
    fabric(c,name+' Hem',under,cell('#53132E','#330B23'),inside=j<0,
           row08='front',side08=label[0])


def lights():
  c=group('P','Fringe sheen')
  for label,j,a,b,h,i in blocks():
    u,height,at=bang(a,b,h,i,j)
    stripe(c,'Edge '+label,j,i,u,at,[.554,.612,1.21,1.57][i],
           row08='front',side08=label[0])
