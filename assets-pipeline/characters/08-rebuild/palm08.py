"""08Z. Relaxed hand with a projecting thenar pad and four dorsal ridges."""
from math import tau,sin,cos
from grid08 import BOTH,group,lining,fabric,mix,gate,spot,Rail,power,steps
from tint08 import cell


BASE=Rail((461.,152.61,20.7,11.87,10.91),(470.,153.49,22.2,11.47,11.43),
          (478.,154.76,24.22,10.94,13.28),(489.,154.93,25.36,12.84,16.85),
          (499.,156.34,26.12,12.27,19.4),(508.,159.27,26.74,10.08,20.54),
          (514.,160.97,26.42,8.92,20.26),(519.65,161.6,26.49,7.43,18.99),
          (522.5,161.68,26.24,.84,16.81))


def palm(a,t,pad=.0):
  x,d,r,b=BASE(t)
  s=sin(a)
  f=cos(a)
  saddle=spot(t-493.,13.)*gate(f,.06,.71)*gate(s,.0,-.78)
  hollow=spot(t-505.,10.)*spot(f,.37)*gate(s,-.32,-.81)
  bone=gate(s,.4,.86)*spot(t-508.,13.)*(.54+.45*cos(f*13.2-1.27))
  taper=gate(t,473.,509.)
  theta=power(s,.9-.229*taper)
  z=power(f,.966-.149*taper)
  dx=theta*(r+pad)+hollow*1.44-3.74*saddle+bone*.927-.94*z*taper
  edge=gate(t,500.,522.)*(2.11*f*f+3.81*gate(f,-.183,-.937)+.58*cos(12.4*z-2.6))
  return x+dx,t-edge,d+z*(b+pad)+1.96*saddle-1.45*s*taper


def cast(c,j,k,name,ink,pad=.0):
  rows=[]
  for v in steps(40):
    t=mix(465.,522.5,v)
    edge=[]
    for u in steps(56,False):
      x,y,d=palm(tau*u,t,pad)
      edge.append((j*x,y,d))
    rows.append(edge)
  shell=fabric(c,name+' '+k,rows,ink,loop=True,inside=j<0,side08=k)
  lining(c,shell,.46 if not pad else .7)
  return shell


def draw():
  for k,j in BOTH:
    c=group('Z'+k,'Palm '+k)
    cast(c,j,k,'Palm',cell('#F39B6C','#C26243'))
