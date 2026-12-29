"""Two settling dips, first acceleration and a separate float over the lip."""
from math import sin,cos,pi
from marks import SIDES,Rail,ease
from track_tools.puppet import Pose,point,rx,ry,rz
from effort import Gear,arm,step,support,stream,stride,PRESS
from pressure import target


# Grid in 5.2 s. She loads, stands to take air, settles again and exhales.
# % / compression / attention / face tilt / draw of the arms / bounce
READY=Rail([(0,.047,.036,2.4,.12,0),(13,.098,.069,.9,.16,.4),
            (24,.72,.224,6.7,.367,1.3),(32,.81,.281,7.9,.373,1.18),
            (43,.17,.32,1.03,.258,3.09),(51,.051,.355,-1.51,.269,3.18),
            (63,.63,.61,4.11,.561,4.3),(72,.971,.883,9.34,.871,4.67),
            (78,.749,.93,5.88,.906,5.12),(89,.62,1,2.61,1,6.19),(100,.62,1,2.61,1,6.28)])


def gather(rig,compression,watch,nod,draw,beat):
  root=point(-.012+.031*watch,-.093+.052*watch,.937-.098*compression-.037*watch)
  p=Pose(rig,root)
  p.set('Pelvis',rz(-3.73-6*watch)@rx(4.06+6.7*compression))
  p.set('Core',rx(5.34+17*watch+6.87*compression)@rz(1.89*draw))
  chest=rx(7+21.61*watch+4.98*compression)@rz(4.31+13.13*draw)
  p.set('Rib',chest)
  p.set('Neck',rx(4.21+10*watch)@rz(6.31*watch))
  head=rx(3.1+4.29*watch+nod)@rz(1.91*watch)
  p.set('Head',head)
  stream(p,chest,head,.71,beat,.09)
  arm(p,'L',1,chest,-13.81-52.81*draw,42.19-39.66*draw,13.11+4.92*watch,-8,
      .38+.43*watch,flank=12.17*watch)
  arm(p,'R',-1,chest,5.31+28.67*draw,66.13+61.21*draw,11.7,-2,.34+.45*watch)
  support(p,'L',1,.278,6,-3)
  support(p,'R',-1,-.312,26+13*watch,-22-11*watch)
  return p


def mark(rig,f):
  return gather(rig,*READY(f))


def idle(rig,f):
  beat=f*2*pi/100
  return gather(rig,.056-.051*cos(beat),.016,.91*sin(beat),.09+.035*sin(beat),beat)


# Ground distance accelerates quadratically over the first half-cycle.
# The trailing foot leaves its own block and passes under the body.
BACK=Rail([(0,-.336,.204,39,-33),(11,-.373,.221,51,-43),
           (23,-.41,.293,72,-24),(34,-.319,.446,81,-6),
           (47,-.087,.549,68,0),(60,.094,.568,54,0),
           (71,.221,.471,32,-1),(84,.281,.324,8,0),
           (93,.211,.202,4,-2),(100,.154,.161,6,-3)])


def fire(rig,f):
  q=.84*f/100
  phase=2*q*q if q<.5 else q
  power=ease(phase,.09,.77)
  g=Gear(2.1,.263+.274*power,28.09-9.12*power,.973-.11*power,.057-.046*power)
  p=stride(rig,phase*100,g)
  if phase>=.5:
    return p
  initial=mark(rig,100)
  u=q*2
  # Blend the torso and arms before solving the two feet.
  t=ease(u,0,.91)
  body=Pose(rig,initial.root.lerp(p.root,t))
  for bone in rig.data.bones:
    name=bone.name
    if name.startswith(('Thigh','Shin','Foot','Toe')):
      continue
    body.set(name,initial.rotation(name).slerp(p.rotation(name),t))
  if phase<=.16:
    a,b=PRESS(phase*100)
    support(body,'L',1,.278-2.1*phase,a,b)
  else:
    pos=p.origin('FootL')
    body.bend('ThighL','ShinL',pos,point(.031,1,0))
    body.set('FootL',p.rotation('FootL'))
    body.set('ToeL',p.rotation('ToeL'))
  x,h,a,b=BACK(100*u)
  goal=target('R',-1,-.312-2.1*phase,a,b)
  goal=goal.lerp(point(-.119,x,h),ease(u,.118,.31))
  goal=goal.lerp(p.origin('FootR'),ease(u,.863,1))
  step(body,'R',-1,goal,a,b)
  return body


def float_over(rig,f):
  u=f/100
  p=Pose(rig,point(.004,.041,.912+.061*sin(u*pi)))
  p.set('Pelvis',rx(9.3)@rz(-7.51+16*u))
  p.set('Core',rx(12.01))
  chest=rx(12.7+4.86*u)@rz(9-16*u)
  p.set('Rib',chest)
  p.set('Neck',rx(9.71))
  head=rx(6+7.36*u)
  p.set('Head',head)
  stream(p,chest,head,.84,pi*2*u,1.28)
  for k,j in SIDES:
    swing=j*(1-2*u)
    arm(p,k,j,chest,-23-29*swing,50-37*swing,23.19+6.35*sin(pi*u),-5,.46)
    step(p,k,j,point(.144*j,-.062+.344*swing,.391-.094*swing+.172*sin(pi*u)),
         51-36*swing,-9)
  return p
