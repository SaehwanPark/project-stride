"""Ankle targets, arm swing, watch presentation and individual finger curl."""
from math import atan2
from mathutils import Quaternion,Vector
from track_tools.puppet import point,rx,ry,rz
from drafting import SIDE,world


def hand(p,side,q,amount):
  j=SIDE[side]
  p.set('Hand'+side,q)
  for digit,middle,bend,tip in [('Index',42,70,24),('Middle',47,78,28),
                                ('Ring',55,81,32),('Little',58,74,27)]:
    for i,deg in enumerate([middle,middle+bend,middle+bend+tip]):
      # Leave a narrow channel under the fingers. The thumb comes around
      # the index side first, never through the middle of the palm.
      p.set(digit+str(i)+side,q @ ry(j*amount*deg))
  for i,a in enumerate([21,34,43]):
    p.set('Thumb'+str(i)+side,q @ rx(amount*a) @ ry(j*amount*(9-i*12)))


def swing(p,side,back,fore,flare,cross,turn,curl):
  j=SIDE[side]
  p.line('Upper'+side,rx(back) @ ry(-j*flare))
  orient=rx(fore) @ ry(j*cross)
  p.line('Lower'+side,orient @ rz(j*turn))
  relaxed=orient @ rz(j*turn) @ ry(j*2) @ rx(3)
  p.line('Hand'+side,relaxed)
  hand(p,side,p.rotation('Hand'+side),curl)


def glance(p,lift=1.):
  # Bring the uncovered arm across the lower ribs. Rotate the dorsal side
  # toward the eyes, preserving the line from elbow to wrist.
  end=point(.039,.305,1.193)
  end+=point(.041,.017,-.145)*(1-lift)
  p.bend('UpperL','LowerL',end,point(.69,-.42,-1))
  fore=p.rotation('LowerL')
  axis=(fore @ p.rest('LowerL')).normalized()
  to_eye=p.origin('Head')-end
  face=fore @ Vector((.92,-.249,.366))
  face=(face-axis*axis.dot(face)).normalized()
  target=(to_eye-axis*axis.dot(to_eye)).normalized()
  q=Quaternion(axis,atan2(face.cross(target).dot(axis),face.dot(target)))
  p.set('LowerL',q @ fore)
  hand(p,'L',q @ fore @ ry(-1),.23)


def strike(j,position,pitch,roll=0,raise_by=0):
  # At high heel lift, the forefoot can remain almost horizontal.
  angle=rx(pitch)
  toe=rx(roll)
  first=world((67*j,904,-10))
  hinge=world((70.8*j,967.6,55.44))
  centre=world((70.09*j,986,59.02))
  support=angle @ (hinge-first) + toe @ (centre-hinge)
  return point(j*position[0],position[1],raise_by)-support,angle,toe


def foot(p,side,floor,pitch,roll,clearance=0):
  j=SIDE[side]
  aim,heel,toe=strike(j,floor,pitch,roll,clearance)
  miss=p.bend('Thigh'+side,'Shin'+side,aim,point(j*.128,1,0))
  p.set('Foot'+side,heel)
  p.set('Toe'+side,toe)
  return miss


def coast(p,side,x,forward,level,pitch,toe=0):
  # In flight the ankle is the target. Project the end by a small amount
  # if the knee cannot straighten further under the current hip.
  j=SIDE[side]
  miss=p.bend('Thigh'+side,'Shin'+side,point(j*x,forward,level),point(j*.128,1,0))
  p.set('Foot'+side,rx(pitch))
  p.set('Toe'+side,rx(pitch+toe))
  return miss
