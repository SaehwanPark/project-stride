"""D12. Facing over the midfoot, punched at five distinct stations."""
from math import tau,sin,cos,pi
from grid08 import BOTH,mix,group,gate,spot,steps,fabric,lining
from tint08 import cell
from cushion08 import FORM
from vamp08 import VAMP,shape


def bridge(side,u,d):
  s=FORM(d)[0]
  t,_,_=VAMP(d)
  adjust=gate(d,50.,21.)
  inner=11.32+.45*adjust
  edge=shape(side,.483,d,1.27)[0]
  outer=min(21.37+2.3*adjust,(edge-s)*side)
  w=mix(inner,outer,u)
  t-=gate(d,46.,28.)*4.32
  # Bend over the top edge of the tongue and follow the side quarters.
  lo,hi=.0,.517
  for _ in range(14):
    v=.5*(lo+hi)
    x,y,_=shape(side,v,d,1.63)
    if (x-s)*side<w:lo=v
    else:hi=v
  return s+side*w,mix(t-2.97,y,gate(u,-.31,.91)),d


def draw():
  for k,j in BOTH:
    c=group('D12'+k,'Eyestays '+k)
    for label,side in [('Outer',1),('Inner',-1)]:
      shape=[]
      for f in steps(41):
        line=[]
        for g in steps(13):
          d=mix(27.37+3.31*g,81.51-3.52*g,f)
          x,t,d=bridge(side,g,d)
          line.append((j*x,t,d))
        shape.append(line)
      ob=fabric(c,label+' facing '+k,shape,cell('#FFE9ED','#D1A4B1'),inside=j*side<0,shoe=k)
      lining(c,ob,.362,'#9D4C66')


HOLES=[34.78,44.16,54.43,64.82,75.41]


def hole(side,n,u=.0,v=.0):
  d=HOLES[n]+v
  x,t,d=bridge(side,.509+u/(7.97+2.31*gate(d,34.,75.)),d)
  return x,t-.56,d


def rings():
  for k,j in BOTH:
    c=group('D13'+k,'Eyelets '+k)
    for label,side in [('Outer',1),('Inner',-1)]:
      for n in range(5):
        rows=[]
        for r in (.01,1.27,1.54,2.165,2.46):
          line=[]
          for s in steps(18,False):
            x,t,d=hole(side,n,r*cos(tau*s),r*.781*sin(tau*s))
            line.append((j*x,t-.281*spot(r-1.97,.62),d))
          rows.append(line)
        ob=fabric(c,label+' ring '+k+str(n),rows,[cell('#82113A'),cell('#EA2F6D','#AB183E'),
                  cell('#FFA2AE','#E8738A')],loop=True,aim=(.0,-1.,.5),shoe=k)
        for f in ob.data.polygons:f.material_index=(0,1,2,1)[f.index//18]
