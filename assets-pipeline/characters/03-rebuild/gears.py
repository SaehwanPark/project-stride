"""Other effort levels in Mina's cadence. The simulation advances the phase."""
from dataclasses import dataclass
from math import cos,pi,sin
from balance import trunk
from drafting import Curve,SIDE,ease,mix
from limbs import coast,foot,strike,swing
from trailing import follow
from cycle import FREE,LOAD,ROLL,SWING


@dataclass(frozen=True)
class Gear:
  travel: float
  depth: float
  pitch: float
  swing: float
  fist: float
  nod: float
  wind: float


# A running release, a shorter catch when spent and a late chase. Even
# at the same phase their extension, carriage and timing are different.
EASY=Gear(2.1,.88,9,.56,.34,2.8,.36)
CRUISE=Gear(3.24,.869,16,.8,.54,3.7,.714)
HUNT=Gear(4.32,.85,25.7,1.04,.82,5.4,1)
SPENT=Gear(3.41,.83,23.8,.676,.26,13.22,.67)
BRAKE=Gear(3.27,.848,3.11,.723,.18,2.19,.57)
QUIET=Gear(2.36,.880,5.65,.4,.114,2.4,.212)

LOW=Curve([
 (.2,-.24,.18,35,-35),(.255,-.329,.218,51,-17),
 (.33,-.36,.283,69,-8),(.411,-.322,.332,64,0),
 (.495,-.263,.36,57,0),(.563,-.188,.353,45,-1),
 (.646,-.053,.318,38,-2),(.735,.116,.26,18,-4),
 (.803,.199,.221,7,0),(.896,.231,.174,-3,1),
 (.939,.222,.158,-2,1),(.975,.204,.147,0,0),
 (1,.16,.143,0,0)
])


def junction(lead,hinge,travel,run,t):
  # Reconnect each recovery path to the ankle implied by this gear's ball
  # position and roll. Keep the middle of the airborne arc free to vary.
  release=t<.5
  end=.2 if release else 1.
  k=hinge if release else 0
  pitch,roll=ROLL(.2 if release else 0)
  pitch*=mix(.59,1,run)
  roll*=run
  ankle,_,_=strike(1,(.11,lead-travel*k),pitch,roll,.004 if release else .001)
  target=(ankle.x,-ankle.y,ankle.z,pitch,roll-pitch)
  blend=ease(.378,.2,t) if release else ease(.824,1,t)
  rest=[mix(a,b,run) for a,b in zip(LOW(end),FREE(end))]
  basis=(width(end),*rest)
  return [(a-b)*blend for a,b in zip(target,basis)]


def width(t):
  return .105+.014*sin(2*pi*t)


def turn_leg(p,side,k,gear):
  run=ease(2.1,4.21,gear.travel)
  lead=.11+.08*gear.travel
  hinge=mix(.278,.19,run)
  if k<=hinge:
    pitch,roll=ROLL(k*.2/hinge)
    return foot(p,side,(.11,lead-gear.travel*k),pitch*mix(.59,1,run),
                roll*run,.001+.003*ease(hinge-.018,hinge,k))
  t=.2+.8*(k-hinge)/(1-hinge)
  # Short, loose recovery when breathing down. Draw up the heel before
  # bringing the knee through on the finishing burst.
  when=t+(.022 if gear is SPENT else -.012 if gear is HUNT else 0)*sin(pi*(t-.2)/.8)
  motion=[mix(a,b,run) for a,b in zip(LOW(when),FREE(when))]
  offset,h,angle,bend=motion
  if gear is HUNT:
    h+=.038*sin(pi*ease(.24,.8,t))
  h*=1-(.34 if gear is SPENT else .24 if gear is BRAKE else .13 if gear is QUIET else 0
         )*ease(.21,.44,t)*ease(.957,.72,t)
  walk=(width(t),offset,h,angle,bend)
  delta=junction(lead,hinge,gear.travel,run,t)
  return coast(p,side,*(v+d for v,d in zip(walk,delta)))


def carry(p,side,k,gear):
  shift=.019 if gear is BRAKE else .028 if gear is SPENT else -.013 if gear is HUNT else 0
  back,fore,flare,cross,roll=SWING((k+shift)%1)
  wide=ease(14,33,back)*ease(83,63,back)
  back=mix(6,back,gear.swing)
  fore=mix(-33,fore,gear.swing)
  if gear is SPENT:
    fore+=11.4
  elif gear is BRAKE:
    back-=10
    fore-=3.5
  elif gear is QUIET:
    fore+=4.86
  flare+=6.97*wide+5.54*(1-gear.swing)
  cross-=10.93*wide+8.31*(1-gear.swing)
  swing(p,side,back,fore,flare,cross,roll,gear.fist)


def shifted(rig,t,gear):
  v=t%1
  h,tilt,nod=LOAD(v%.5)
  freq=2*pi*(v-.098)
  z=gear.depth+(h-.86)*(.84 if gear is SPENT else gear.swing*.73+.25)
  yaw=11.84*cos(2*pi*(v+.165))*gear.swing
  rise=3.6*cos(freq)*gear.swing
  if gear is SPENT:
    rise*=1.4
  p=trunk(rig,(.014*cos(freq),.013 if gear is BRAKE else 0,z),
          gear.pitch+(tilt-22.3)*gear.swing,yaw,-rise,
          gear.nod+(nod-5)*gear.swing,yaw*.058)
  for side,j in SIDE.items():
    k=(v+(0 if j>0 else .5))%1
    missed=turn_leg(p,side,k,gear)
    if missed>.001:
      print('GEAR REACH',gear.travel,side,round(k,4),round(missed*1000,2))
    carry(p,side,k,gear)
  return follow(p,v,gear.wind,-.37 if gear is BRAKE else 0)
