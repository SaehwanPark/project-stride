"""Aki's short pitch. Left dark sock supports first, white right leads out."""
from dataclasses import dataclass
from math import tau,sin,cos
from grid08 import BOTH,Rail,mix,gate,spot
from track_tools.puppet import Pose,point,rx,ry,rz
from guard08 import exchange
from pad08 import cycle,plant

# Phase, vertical travel, small forward gather and the pitch of the ribcage.
RHYTHM=Rail((-.17,.914,.056,14.1),(-.08,.902,.055,14.2),
  (.0,.871,.062,15.24),(.066,.854,.071,17.35),
  (.114,.871,.076,17.53),(.16,.892,.08,16.62),
  (.245,.911,.065,14.89),(.333,.914,.056,14.1),
  (.42,.902,.055,14.2),(.5,.871,.062,15.24),
  (.566,.854,.071,17.35))


@dataclass(frozen=True)
class Pace:
  metres:float
  u:float
  snap:float=.0
  rival:float=.0
  drag:float=.0
  airborne:float=.0
  brake:float=.0


FULL=10.5*.9628/2.28
MARCH=2.1
RACE=Pace(FULL,1.)
BREAK=Pace(FULL,1.,snap=1.)
DRIVE=Pace(3.25*.9628,.593)
JOG=Pace(MARCH,.0)


def stream(pose,p,force,gust=.0,turn=.0):
  head=pose.rotation('Head')
  wave=sin(tau*(2.*p-.14))
  delayed=sin(tau*(2.*p-.28))
  tail=force*(10.64+3.5*wave)+gust
  pose.set('Nape',head@rx(tail))
  pose.set('Fringe',head@rx(force*(1.01+1.32*delayed)+.3*gust))
  for k,j in BOTH:
    spring=force*sin(tau*(p+.36*j))
    side=force*(4.2+2.6*delayed)-j*turn
    pose.set('Wing'+k,head@ry(-j*side)@rx(.88*tail+j*spring*1.41))
    pose.set('Tip'+k,head@ry(-j*(side+.84))@rx(.476*tail+spring*1.7))
    lift=force*(8.1+3.9*delayed+1.73*spring)+gust*.52
    pose.set('Vent'+k,pose.rotation('Core')@rx(lift)@ry(-j*(lift*.21+spring)))


def trunk(pose,p,pace):
  u,snap,look,drag=pace.u,pace.snap,pace.rival,pace.drag
  fall=p%.5
  _,_,pitch=RHYTHM(fall)
  beat=cos(tau*(p+.092))
  drift=sin(tau*(p-.046))
  yaw=(6.6+4.12*u+1.06*snap)*beat+2.7*u*cos(tau*(p+.162))
  side=-1.68*drift+look*2.8
  lean=mix(7.93,pitch,u)+2.35*snap+3.21*drag
  lean-=5.39*pace.brake
  pose.set('Pelvis',rz(-beat*(4.16+2.95*u))@rx(3.9+2.3*u)@ry(-1.55*drift))
  pose.set('Core',rz(-beat*1.82)@rx(.78*lean)@ry(.26*side))
  pose.set('Rib',rz(yaw+look*2.9)@ry(side)@rx(lean))
  pose.set('Neck',rz(yaw*.48+look*7.42)@ry(.52*side)@rx(.56*lean))
  chin=1.43+.152*lean+1.02*sin(tau*(2.*p-.087))+drag*8.-.53*snap
  chin+=pace.brake*(1.89+1.16*drift)
  pose.set('Head',rz(yaw*.112+13.6*look)@ry(.5*side)@rx(chin))
  stream(pose,p,.315+.637*u+.13*snap-.27*drag-.153*pace.brake,turn=look*2.8)


def stride(rig,soles,pace):
  u=pace.u
  rails={k:cycle(soles[k],j,pace.metres,u) for k,j in BOTH}
  def build(p):
    p=p%1.
    z,d,_=RHYTHM(p%.5)
    z=mix(.884+.641*(z-.884),z,u)-.014*pace.drag
    d=mix(.033,d,u)+.004*pace.snap
    sway=.0094*cos(tau*(p-.056))-.017*pace.rival
    pose=Pose(rig,point(sway,d,z))
    trunk(pose,p,pace)
    for k,j in BOTH:
      t=(p+(.5 if j<0 else .0))%1.
      if abs(t-.16)<1.e-7:t=.16
      if t>1.-1.e-7:t=.0
      ankle,foot,tip=rails[k](t)
      if pace.airborne:
        ankle+=point(.053*j,.065*cos(tau*t),.108+.068*sin(tau*t))
        foot=foot@rx(11.)
        tip=tip@rx(13.)
      missed=plant(pose,k,j,ankle,foot,tip,.036-.091*spot(t-.441,.117)+.078*pace.airborne)
      if missed>.0002:print('REACH',k,round(t,4),round(missed*1000.,2))
      exchange(pose,k,j,t,u,pace.snap,pace.rival,pace.drag+.49*pace.brake,pace.airborne)
    return pose
  return build
