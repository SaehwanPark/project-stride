"""Mina's first step. Split time follows progress until the opposing strike."""
from math import pi,sin
from balance import ready,trunk
from drafting import Curve,SIDE,ease,mix
from limbs import coast,foot,swing
from trailing import follow
from gears import EASY,shifted
from track_tools.puppet import Pose

# Forward position and height of the ankle, forefoot pitch and hinge.
PUSH=Curve([
 (0,-.21944,.19037,45,-45),(.052,-.259,.202,58,-41),
 (.123,-.323,.298,77,-18),(.192,-.297,.41,77,-6),
 (.267,-.14,.46,57,-3),(.36,.091,.325,25,-6),
 (.433,.196,.194,6,-3),(.472,.202,.16,1,-1),(.5,.15873,.1427,0,0)
])
PASS=Curve([
 (.248,-.23956,.19052,49,-46),(.309,-.404,.305,71,-22),(.446,-.357,.45,86,-3),
 (.551,-.153,.497,55,-1),(.62,.003,.41,32,0),(.757,.18,.261,13,-2),
 (.84,.216,.205,2,0)
])
ELBOW=Curve([
 (0,62,-20,-35,-130),(.069,45,-40,-22,-116),
 (.16,-4,-91,27,-50),(.283,-42,-127,68,14),(.347,-44,-131,71,27),
 (.427,-37,-122,65,6),(.529,-15,-98,44,-39),
 (.66,25,-48,-7,-88),(.791,51,-5,-28,-117),(.84,41,-13,-31,-116)
])


def combine(start,end,t):
  p=Pose(start.rig,start.root.lerp(end.root,t))
  for name in start.bones.keys():
    p.set(name,start.rotation(name).slerp(end.rotation(name),t))
  return p


def leave(rig,t):
  if t<=0:
    return ready(rig,5.2)
  rise=ease(.06,.54,t)
  root=(.007*sin(2*pi*t),.07*(1-rise),.77+.088*rise+.021*sin(4*pi*t))
  p=trunk(rig,root,38-14*rise,9.6*sin(2*pi*(.373-t)),1.35*sin(2*pi*t),10.2-4.1*rise,0)
  if t<=.248:
    pitch=49*ease(.091,.248,t)
    foot(p,'L',(.106,.277-2.1*t),pitch,3*ease(.232,.248,t),.001)
  else:
    coast(p,'L',.10066,*PASS(t))
  if t<.5:
    coast(p,'R',.10766-.005*ease(.254,.5,t),*PUSH(t))
  else:
    foot(p,'R',(.108,.278-2.1*(t-.5)),39*ease(.599,.767,t),0,.001)
  left,ls,right,rs=ELBOW(t)
  for side,j in SIDE.items():
    b,f=(left,ls) if j==1 else (right,rs)
    belt=ease(10,39,b)*ease(81,58,b)
    swing(p,side,b,f,14.3+8.4*belt,4.8-17.91*belt,12,.663)
  follow(p,t,.24+.392*rise,.41*sin(t*pi))
  if t<.132:
    p=combine(ready(rig,5.2),p,ease(0,.132,t)**.46)
  if t>.457:
    p=combine(p,shifted(rig,t,EASY),ease(.457,.818,t))
  return p


def settle(rig,t):
  h=sin(2*pi*t)
  p=trunk(rig,(.009*h,.007,.926+.003*h),2.61+h,.95+h,1.9,1.4+.8*h,2.6*h)
  for side,j in SIDE.items():
    foot(p,side,(.129,.113+.006*j),0,0,.0006)
    swing(p,side,9.81+1.74*j*h,-15.35-2.91*j*h,19.71,-12.7,7,.128)
  return follow(p,t,0,.16*h)
