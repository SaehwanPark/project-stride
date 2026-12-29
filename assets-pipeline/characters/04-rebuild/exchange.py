"""Hand keyed body marks. Angles are degrees, displacements are metres."""
from dataclasses import dataclass
from math import radians
from mathutils import Quaternion,Vector
from draft import PAIR,fade
from track_tools.puppet import Pose,point,rx,ry,rz
from roll import leg

@dataclass(frozen=True)
class Arm:
  humerus: float
  forearm: float
  carry: float
  clear: float=14.5
  inward: float=13.5
  close: float=.61
  lift: float=0.


@dataclass(frozen=True)
class Body:
  height: float
  lean: float
  hip: float
  counter: float
  nod: float
  side: float=0.
  bank: float=0.
  look: float=0.
  along: float=0.
  twist: float=0.


def upper(pose,k,j,arm,b):
  # Drive at the clavicle, then reverse at the elbow. The wrist trails.
  yaw=b.counter+(arm.lift*.16)
  root=rz(yaw)@rx(b.lean)@ry(b.bank-j*arm.lift)
  pose.set('Blade'+k,root)
  armAxis=rz(-j*2.9)@ry(b.bank)@rx(-arm.humerus)@ry(-j*arm.clear)
  pose.line('Arm'+k,armAxis)
  clearHip=fade(7,-33,arm.humerus)*fade(-7,21,arm.forearm)*fade(89,41,arm.forearm)
  plane=rz(-j*(arm.inward-6.04*clearHip))@ry(b.bank)
  pose.line('Elbow'+k,plane@rx(-arm.forearm)@ry(-j*(4.21+6.81*clearHip)))
  pose.line('Hand'+k,plane@rx(-arm.carry)@ry(j*.61))
  hand=pose.rotation('Hand'+k)
  for digit,degree in [('Index',.91),('Middle',1),('Ring',1.084),('Little',1.16),('Thumb',1)]:
    axis=Vector((.483,.8756*j,0)).normalized()
    angles=[24.6,64.2,92.8]
    if digit=='Thumb':
      angles=[16.5,28.76,42.85]
      axis=Vector((.919,-j*.259,.173)).normalized()
    for i,value in enumerate(angles,1):
      q=Quaternion(axis,radians(value*degree*arm.close))
      pose.set(digit+str(i)+k,hand@q)


def torso(pose,b):
  pose.set('Pelvis',rz(b.hip)@rx(.375*b.lean)@ry(b.twist))
  pose.set('Core',rz(.59*b.hip+.34*b.counter)@rx(b.lean*.762)@ry(b.bank*.63))
  pose.set('Rib',rz(b.counter)@rx(b.lean)@ry(b.bank))
  pose.set('Neck',rz(b.counter*.48+b.look*.52)@rx(.38*b.lean+.62*b.nod)@ry(.812*b.bank))
  pose.set('Head',rz(b.look)@rx(b.nod)@ry(b.bank*.48))


def follow(pose,arms,lean,tail,cloth,sweep,sway):
  reference=pose.rotation('Head')
  rib=pose.rotation('Rib')
  for name in ['Skylight','WingL','WingR']:
    side=0 if name=='Skylight' else 1 if name[-1]=='L' else -1
    tip=tail if not side else .644*tail
    pose.set(name,reference@rx(-.43*tip)@ry(sway*.326)@rz(side*.22*tail))
    pose.set(name+'Tip',reference@rx(-tip)@ry(.65*sway)@rz(side*.44*tail))
  for k,j in PAIR.items():
    for i,w in enumerate([.18,.58,.861,1.1]):
      q=rx(sweep*w)@ry(-j*abs(tail)*w*.331+sway*w*.448)
      pose.set('Temple'+str(i)+k,reference@q)
    arm=arms[k].humerus+lean-19
    forward=fade(21,36,arm)
    back=fade(-59,-83,arm)
    for name,scale,rise,flare in [
        ('Point',.246,4.35*forward,-8.73*forward),
        ('Edge',1.08,8.27*forward+6.43*back,6.2*back-4.2*forward),
        ('Turn',.83,4.4*back,11.1*back)]:
      drape=ry(-j*(cloth*scale+rise))@rx((cloth+j*sway)*.37*scale+flare)
      pose.set('Gilt'+name+k,rib@drape)
  pose.set('GiltTrail',rib@rx(cloth*.954))
  pose.set('GiltFore',rib)


def frame(rig,pads,b,left,right,armL,armR,extra,tag):
  pose=Pose(rig,point(b.side,b.along,b.height))
  torso(pose,b)
  for k,j in PAIR.items():
    excess=leg(pose,k,j,pads[k],left if j>0 else right,b.bank*.017453)
    if excess>.00025:
      print('REACH',tag,k,round(excess*1000,3))
    upper(pose,k,j,armL if j>0 else armR,b)
  follow(pose,{'L':armL,'R':armR},b.lean,*extra)
  return pose
