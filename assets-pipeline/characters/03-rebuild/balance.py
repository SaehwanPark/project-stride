"""Mina's even inhale. A read of the watch, then the open shoulder turns back."""
from math import pi,sin
from track_tools.puppet import Pose,point,rx,ry,rz
from drafting import SIDE,ease
from limbs import foot,glance,swing
from trailing import follow


def trunk(rig,body,tilt,yaw,bank,nod,look):
  p=Pose(rig,point(*body))
  p.set('Pelvis',rz(yaw*-.48) @ ry(bank) @ rx(tilt*.32))
  p.set('Core',rz(yaw*.12) @ ry(bank*.49) @ rx(tilt*.73))
  p.set('Rib',rz(yaw) @ ry(-bank*.53) @ rx(tilt))
  p.set('Neck',rz(look*.66+yaw*.34) @ rx(tilt*.31+nod*.69))
  p.set('Head',rz(look) @ ry(-bank*.23) @ rx(nod))
  for side,j in SIDE.items():
    p.set('Shoulder'+side,rz(yaw*1.16) @ ry(-bank*.31+j*1.9) @ rx(tilt))
  return p


def ready(rig,t):
  # Seconds from the beginning of the normal grid.
  reach=ease(.28,.97,t)*ease(2.14,1.54,t)
  lean=ease(2.19,4.95,t)
  take=sin(2*pi*(t-.44)/3.68)
  root=(.008*reach-.006*lean,.006+.064*lean,.917+.003*take-.141*lean)
  p=trunk(rig,root,4.5+6.67*reach+32.8*lean-1.6*take,
          -4.38*reach+9.63*lean,1.49*reach,2.1+32.7*reach+7.85*lean,4.3*reach)
  foot(p,'L',(.1,.277),0,0)
  foot(p,'R',(.113,-.211),24+21*lean,0,.0009)
  swing(p,'R',12-47*lean,-13-117*lean,18.3-7.5*lean,-13.2+19.7*lean,9+9*lean,.18+.6*lean)
  swing(p,'L',7+55*lean,-14-6*lean,18.9+3.2*lean,-12.13+1.15*lean,5+10*lean,.19+.52*lean)
  if reach>0:
    start={n:q for n,q in p.delta.items()}
    glance(p,reach)
    for n,q in p.delta.items():
      p.delta[n]=start[n].slerp(q,reach)
  return follow(p,t*.356,0,.078*take)
