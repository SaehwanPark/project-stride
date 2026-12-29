"""Gravity at rest. Under wind the tie and the two unjoined hems respond
at different times. No translation or force is applied to the athlete.
"""
from math import pi,sin
from track_tools.puppet import rx,ry,rz
from drafting import SIDE,ease,mix


def follow(p,phase,speed,surge=0):
  hair(p,phase,speed,surge)
  for side,j in SIDE.items():
    fabric(p,side,j,phase,speed,surge)
  return p


def hair(p,phase,speed,surge):
  q=p.rotation('Head')
  for n in p.bones.keys():
    if not n.startswith('Wisp'):
      continue
    k=int(n[-1])
    arc=sin(4*pi*(phase-.028*k-.062))
    twist=sin(2*pi*(phase-.043*k))
    if n.startswith('WispFan'):
      # Preserve a softer margin on the short high strands.
      high=n.startswith(('WispFanhigh','WispFanarc','WispFanfine'))
      pull=16 if high else 32
      angle=speed*(pull+6.2*arc+6.3*twist)+surge*6
      left=3.7*speed*sin(2*pi*phase-1.3-k*.31)
      tilt=rx(angle) @ ry(left) @ rz(-.46*left)
      p.set(n,q.slerp(tilt,[.59,.87,1][k]))
    else:
      out=.45+k*.33
      fringe='Brow' in n or 'Centre' in n
      sign=-1 if 'Side' in n else 1
      shift=.26 if fringe else .96
      pitch=out*shift*(speed*(5.81+2.96*arc)+surge*3.4)
      p.set(n,q @ ry(-sign*out*shift*speed*(3.34+1.34*twist)) @ rx(pitch))


def fabric(p,side,j,phase,speed,surge):
  pelvis=p.rotation('Pelvis')
  femur=p.rotation('Thigh'+side)
  leg=femur @ p.rest('Thigh'+side).normalized()
  # Front follows the lifting thigh. Rear follows extension. Leave the
  # opposite edge free to settle instead of rolling the whole panel up.
  push=ease(-.24,.27,leg.y)
  for k in range(5):
    u=k/4
    factor=mix(.86-.88*u,.072+.72*u,push)
    for n in range(4):
      distance=(n+.4)/3.4
      wave=sin(2*pi*(phase+.5*(j<0)-.069*n-.09*u))
      flap=distance*(.77+.23*u)
      open_angle=1.47+5.9*abs(leg.y)+speed*(4.72+2.16*wave)
      pitch=flap*(speed*(15+8.12*wave+5*u)+surge*12.46)
      turn=pelvis.slerp(femur,min(.94,max(0,factor+.054*(1-distance))))
      p.set('Veil'+str(k)+str(n)+side,rx(pitch) @ ry(-j*open_angle) @ turn)
