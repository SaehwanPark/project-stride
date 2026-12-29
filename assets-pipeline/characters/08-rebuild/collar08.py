"""J1. Turned collar. The front seam dips below the piping at the shoulder."""
from math import tau,cos,sin
from grid08 import group,lining,fabric,steps,mix,gate,spot,Rail
from tint08 import cell

NECK=Rail((.0,26.88,30.18,-29.4),(.05,27.03,30.44,-29.93),(.45,27.36,31.52,-30.8),
          (.69,28.94,33.15,-31.1),(.87,33.03,35.91,-32.62),(1.,34.73,37.14,-33.88))


def neck(a,p,offset=.0):
  w,f,b=NECK(p)
  s=sin(a)
  z=cos(a)
  dip=spot(s,.78)*gate(z,.03,.91)
  start=153.68+2.32*z
  end=178.1+5.97*z+2.53*dip
  t=mix(start,end,p)
  crease=spot(p-.714+.13*s,.084)*gate(z,.12,.81)
  r=.87*crease-.76*spot(p-.84+.13*s,.071)
  return (w+r+offset)*s,t,z*((f if z>0. else -b)+offset+r)


def draw():
  c=group('J1','Raised collar')
  line=[(0.,-5.),(-.018,-1.),(0.,.16)]
  line.extend((r,.0) for r in steps(25) if r>0.)
  rows=[[neck(tau*s,p,d) for s in steps(72,False)] for p,d in line]
  body=fabric(c,'Collar',rows,cell('#412433','#241020'),loop=True)
  lining(c,body,.85,'#1A0914')
  seam=[[neck(tau*s,p,.41) for s in steps(72,False)] for p in (.911,.943)]
  fabric(c,'Collar join',seam,cell('#2E1621','#1D0E16'),loop=True)
