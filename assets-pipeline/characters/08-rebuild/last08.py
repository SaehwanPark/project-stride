"""08H5. Covered foot for sizing. Its centre line turns out slightly at the toe."""
from math import pi,tau,sin,cos
from grid08 import group,fabric,lining,mix,gate,steps,spot,power,BOTH,Rail
from leg08 import limb
from tint08 import cell

LAST=Rail((887.,19.61,24.8,6.42,-14.8),(910.5,21.16,30.6,5.15,-20.4),
          (924.,20.,47.9,14.07,-22.3),(940.,21.4,64.7,19.,-24.23),
          (949.,25.8,87.4,52.36,-26.3),(958.,29.81,108.7,66.13,-26.85),
          (965.,29.66,111.2,68.42,-27.3),(971.,26.4,96.18,64.11,-24.3),
          (974.,20.4,77.21,56.42,-20.7))


def foot(a,t):
  x,d=limb(a,t,1.41)
  blend=gate(t,908.,926.)
  w,f,o,b=LAST(t)
  k=cos(a)
  z=o+(f-o if k>0 else o-b)*power(k,.813)
  heel=1.-.26*gate(z,42.,7.)*gate(t,936.,956.)
  hollow=spot(z-26.,24.)*gate(t,941.,963.)
  half=w*heel*power(sin(a),.822)
  s=97.73+.087*(z-3.8)+half+5.12*hollow*gate(half,-.0,-18.)
  return mix(x,s,blend),t-8.3*hollow,mix(d,z,blend)


def draw():
  for k,j in BOTH:
    c=group('H5'+k,'Fitting sock '+k)
    shell=[]
    for v in steps(74):
      boundary=[]
      for r in steps(62,False):
        x,t,d=foot(tau*r,mix(870.,974.,v))
        boundary.append((j*x,t,d))
      shell.append(boundary)
    for w in (.64,.28,.001):
      shell.append([(97.42*j*(1.-w)+w*x,y+.54*(1.-w),z*w+(1.-w)*22.) for x,y,z in shell[74]])
    grip=fabric(c,'Fitting '+k,shell,cell('#997C94','#61465D'),inside=j<0,
                loop=True,practice=True,side08=k)
    lining(c,grip,.78)
