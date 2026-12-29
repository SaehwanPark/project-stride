"""The shoulder follows the chest, then pulls the upper arm back past it."""
from math import radians
from mathutils import Quaternion
from paddle import FINGERS
from tracing import BOTH,mix
from track_tools.puppet import point,rx,ry,rz,Pose


def centre(actor,hip,yaw,bank,lean,twist,nod,side=0.,bend=0.,lead=.026,gaze=0.):
  back=rz(yaw)@rx(.46*lean)@ry(bank)
  chest=rz(twist)@rx(lean)@ry(bend)
  bones=actor.data.bones
  middle=(bones['ThighL'].head_local+bones['ThighR'].head_local)*.5
  base=point(side,lead,hip)-back@(middle-bones['Pelvis'].head_local)
  pose=Pose(actor,base)
  pose.set('Pelvis',back)
  pose.set('Centre',back.slerp(chest,.56))
  pose.set('Rib',chest)
  eyes=rz(gaze)@rx(nod)@ry(.36*bend)
  pose.set('Neck',chest.slerp(eyes,.67))
  pose.set('Head',eyes)
  return pose


def close(pose,k,j,grip):
  hinge=point(-j*.321,.947,0)
  for i,(_,name,_) in enumerate(FINGERS):
    last=pose.rotation('Hand'+k)
    if not i:
      # Oppose the pad toward the curled index instead of making a ring.
      last=last@rx(12.*grip)@rz(-j*14.*grip)
    small=i/4.
    curl=(14.,19.,17.) if not i else (53.+12.*small,66.+10.*small,25.+9.*small)
    for h,angle in enumerate(curl):
      last=last@Quaternion(hinge,radians(-j*grip*angle))
      pose.set(name+str(h)+k,last)


def arm(pose,k,j,shoulder,elbow,wrist,fan,across,grip=.82,shrug=0.,push=0.,roll=-4.):
  blade=pose.rotation('Rib')@rz(-j*push)@ry(-j*shrug)
  pose.set('Collar'+k,blade)
  pose.line('Upper'+k,rx(-shoulder)@ry(-j*fan))
  pose.line('Lower'+k,rx(-elbow)@ry(-j*across))
  pose.line('Hand'+k,rx(-wrist)@ry(-j*across*.63)@rz(j*roll))
  close(pose,k,j,grip)


def lag(pose,k,j,spring,swing,draft,cloth,press):
  head=pose.rotation('Head')
  pose.set('Coil'+k,head@rx(.28*swing)@ry(j*spring*.53))
  pose.set('Fern'+k,head@rx(draft*.51+spring*.35)@ry(-j*(4.11+swing*.24)))
  pose.set('Mint'+k,head@rx(draft+spring)@ry(-j*(8.61+swing*.72)))
  pose.set('Bud'+k,head@rx(1.13*draft+swing)@ry(-j*(11.9+.46*spring)))
  pose.set('Hem'+k,pose.rotation('Pelvis')@rx(cloth)@ry(-j*abs(cloth)*.37))
  pose.set('Draw'+k,pose.rotation('Centre')@ry(j*press))
