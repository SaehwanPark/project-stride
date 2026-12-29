"""Aoi's running posture. All values are metres and absolute angles in degrees."""
from dataclasses import dataclass

from joints import SIDES
from palm import DIGITS
from track_tools.puppet import Pose,point,rx,ry,rz


@dataclass(frozen=True)
class Axis:
  advance:float
  height:float
  hip:float
  twist:float
  pitch:float
  tilt:float
  gaze:float
  look:float=0.
  lean:float=0.
  shift:float=0.


@dataclass(frozen=True)
class Arm:
  drive:float
  fore:float
  palm:float
  out:float
  cross:float
  grip:float
  lift:float=0.


@dataclass(frozen=True)
class Boot:
  ahead:float
  up:float
  pitch:float
  tip:float
  width:float
  toeout:float=1.
  grounded:float=0.


def plant(ahead,pitch,width=.11,tip=0,toeout=0):
  return Boot(ahead,0.,pitch,tip,width,toeout,1.)


def trunk(p,k):
  # The sternum moves over the hip without carrying the eyes down to the track.
  lean=ry(k.lean)
  p.set('Pelvis',lean @ rz(k.hip) @ ry(k.tilt) @ rx(k.pitch*.44))
  p.set('Core',lean @ rz((k.hip+k.twist)*.34) @ rx(k.pitch*.81))
  p.set('Rib',lean @ rz(k.twist) @ ry(-.55*k.tilt) @ rx(k.pitch))
  p.set('Neck',ry(.7*k.lean) @ rz(k.twist*.28+k.look*.32) @ rx(k.pitch*.46+k.gaze*.44))
  p.set('Head',ry(.41*k.lean) @ rz(k.look) @ rx(k.gaze))


def hands(p,side,q,grip):
  sign=SIDES[side]
  for i,(digit,_) in enumerate(DIGITS):
    q1=q
    for j in range(3):
      # Close the ulnar side first. The thumb rests outside the first finger.
      turn=((21,32,16),(34,48,19),(36,55,22),(39,56,24),(45,58,26))[i][j]
      if i==0 and j==0:
        q1=q @ rz(-sign*grip*22) @ rx(grip*9)
      q1=q1 @ ry(sign*turn*grip)
      p.set(digit+str(j+1)+side,q1)


def arm(p,side,k,a):
  s=SIDES[side]
  # The clavicle leads the humerus, returning as the elbow drives behind the waist.
  shoulder=p.rotation('Rib') @ rz(-s*a.drive*.165) @ ry(-s*a.lift)
  p.set('Collar'+side,shoulder)
  base=ry(k.lean) @ rz(k.twist*.42)
  p.line('Upper'+side,base @ rx(-a.drive) @ ry(-s*a.out))
  p.line('Radius'+side,base @ rx(-a.fore) @ ry(s*a.cross))
  q=base @ rx(-a.palm) @ ry(s*(a.cross+3)) @ rz(-s*14)
  p.line('Hand'+side,q)
  hands(p,side,q,a.grip)


def leg(p,side,boot):
  s=SIDES[side]
  # Foot and toe both rotate about their own pivots. Fix the rubber under the ball.
  q=rz(boot.toeout*s) @ rx(boot.pitch)
  toe=rz(boot.toeout*s) @ rx(boot.tip)
  ankle=point(s*boot.width,boot.ahead,boot.up)
  if boot.grounded:
    pivot=p.rest('Foot'+side)
    sole=point(0,0,-18*1.67/969)
    ankle-=(q @ pivot + toe @ sole)*boot.grounded
  miss=p.bend('Thigh'+side,'Shin'+side,ankle,point(.075*s,1,0))
  p.set('Foot'+side,q)
  p.set('Toe'+side,toe)
  return miss


def posture(rig,axis,arms,boots):
  p=Pose(rig,point(axis.shift,axis.advance,axis.height))
  trunk(p,axis)
  for i,side in enumerate(SIDES):
    arm(p,side,axis,arms[i])
    excess=leg(p,side,boots[i])
    if excess>.0003:
      print('REACH',side,round(excess*1000,2),boots[i])
  return p


# S32 stance to support, driven arm, and recovery. First authored safe poses.
CHECKS = {
 'landing':(
    Axis(.075,.884,-6,8,16,1.2,3),
    (Arm(-46,38,44,13,6,.53),Arm(23,105,111,9,17,.41,2)),
    (plant(.464,6),Boot(-.142,.684,62,65,.123))),
 'release':(
    Axis(.081,.888,7,-11,17,-2,3.5),
    (Arm(39,129,134,11,20,.49,3),Arm(-72,8,9,15,5,.34)),
    (plant(-.245,37),Boot(.122,.699,24,28,.117))),
 'fold':(
    Axis(.078,.917,10,-13,15.5,-1.6,2.5),
    (Arm(47,132,137,11,20,.50,4),Arm(-77,-4,-2,12,3,.34)),
    (Boot(-.396,.495,77,85,.119),Boot(.483,.342,-4,-3,.107))),
 'catch':(
    Axis(.069,.91,9,-10,15,-1.4,3),
    (Arm(33,114,121,12,18,.51,2),Arm(-63,13,18,14,2,.41)),
    (Boot(-.277,.624,64,67,.119),Boot(.490,.287,-5,-3,.104))),
}
