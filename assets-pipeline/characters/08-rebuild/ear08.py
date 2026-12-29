"""08B. Lobule, outer rim and the long folded shadow over the concha."""
from math import tau,cos,sin
from grid08 import BOTH,steps,group,fabric,lining,Rail
from tint08 import cell

SECTION=Rail((.001,1.47),(.25,1.86),(.56,3.34),(.78,6.72),(.93,5.35),(1.,-.47))


def rim(j,r,a,raise_by=.0):
  t=96.84+15.76*r*sin(a)
  d=.26+8.11*r*cos(a)+.216*(t-97.)
  x=46.36+SECTION(r)[0]+.246*d-.142*(t-97.)+raise_by
  return j*x,t,d


def draw():
  c=group('B','Helix')
  for k,j in BOTH:
    rings=[]
    for u in steps(24):
      rings.append([rim(j,.001+.999*u,tau*v) for v in steps(44,False)])
    pinna=fabric(c,'Lobe '+k,rings,cell('#FA9F6F','#BF5B3B'),loop=True,inside=j<0)
    lining(c,pinna,.52)
    lines=[]
    for v in steps(4):
      edge=[]
      for u in steps(28):
        a=-2.76+4.11*u
        r=.58-.25*v*sin(u*3.14159)**.52
        edge.append(rim(j,r,a,.37))
      lines.append(edge)
    fabric(c,'Curl '+k,lines,cell('#BC5338','#76322A'),aim=(j,.0,.0))
