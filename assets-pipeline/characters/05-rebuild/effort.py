"""Kai drives through a wide shoulder girdle. Angles in degrees, positions in metres."""
from math import pi,sin,cos
from dataclasses import dataclass
from marks import Rail,SIDES,ease,blend
from bind_kai import FINGERS
from pressure import target
from track_tools.puppet import Pose,point,rx,ry,rz

# One left-foot cycle. The arm is still travelling forward as the opposite
# foot leaves the ground. It opens behind the hip before the hand comes through.
# phase / upper pitch / forearm pitch / elbow space / wrist roll
THROW=Rail([
  (-8,-59,14,12,-6),(0,-38,37,11,-4),(8,-9,69,9,-3),(16,19,109,7,-1),
  (23,34,128,6,1),(32,41,138,6,2),(39,39,135,7,1),(50,24,107,9,-2),
  (57,8,80,10,-5),(64,-18,44,12,-7),(72,-49,10,13,-9),
  (79,-68,-9,14,-9),(85,-72,-7,14,-8),(92,-59,14,12,-6),
  (100,-38,37,11,-4),(108,-9,69,9,-3)])
# Heel back, then up, then under the thigh. The ball moves rearward before strike.
# phase / ankle lead / height / foot pitch / toe relative pitch
FLIGHT=Rail([
  (16,-.26,.2,49,-43),(20,-.4,.257,65,-29),(26,-.514,.434,88,-9),
  (33,-.507,.639,105,-2),(42,-.392,.779,111,1),(49,-.251,.801,102,4),
  (56,-.091,.747,92,2),(65,.117,.683,74,1),(72,.292,.611,51,0),
  (78,.436,.54,32,0),(84,.526,.466,13,-2),(88,.543,.384,3,-2),
  (92,.517,.301,-1,0),(96,.467,.221,1,0),(98,.424,.184,3,-1),
  (100,.368,.151,6,-3)])
# Double-frequency pelvis trajectory and the loading of the ankle.
MASS=Rail([(-8,1.004),(0,.959),(6,.941),(10,.957),(16,1.002),
           (24,1.034),(31,1.041),(36,1.03),(42,1.004),(50,.959),(56,.941)])
PRESS=Rail([(0,6,-3),(3,2,-1),(7,3,-2),(11,16,-13),(14,34,-30),(16,49,-43)])


@dataclass(frozen=True)
class Gear:
  stride: float=4.77
  power: float=1.
  tilt: float=15.61
  pump: float=1.
  drop: float=0.
  opponent: int=0
  tired: float=0.


HUNT=Gear()


def hand(p,k,j,grip):
  # Close the fingers in sequence. Thumb adduction lags the index.
  frame=p.rotation('Hand'+k)
  for i,ray in enumerate(FINGERS):
    q=frame
    if ray=='Thumb':
      q=q@rz(-j*(7+20*grip))
    for n in range(3):
      degrees=[24,33,19][n] if i==0 else [45.3,55.2,23.7][n]
      load=grip*(.812+.057*i)
      f=(degrees*load+1.86) if i else (-degrees*load)
      q=q@ry(j*f)@rx(-load*(4.7 if not i else .86))
      p.set(ray+str(n+1)+k,q)


def arm(p,k,j,chest,upper,fore,wide,roll,grip,flank=0.):
  p.set('Blade'+k,chest@rz(-j*(upper+8)*.123)@ry(-j*1.85))
  def line(name,pitch,spread,yaw):
    p.line(name+k,rz(j*yaw)@rx(-pitch)@ry(-j*spread))
  # The wrist must round the rising thigh before cutting back inside.
  pass_hip=ease(upper,-73,-48)*ease(upper,18,-6)
  line('Upper',upper,wide+5.37*pass_hip,-3.3)
  forward=ease(fore,48,121)
  line('Fore',fore,2.14-6.1*forward+13.7*pass_hip+flank,-5.7)
  p.set('Hand'+k,p.rotation('Fore'+k)@rx(-roll)@rz(-j*(9+11*forward)))
  hand(p,k,j,grip)


def step(p,k,j,target,pitch,flex):
  excess=p.bend('Thigh'+k,'Shin'+k,target,point(j*.031,1,0))
  p.reach=max(getattr(p,'reach',0.),excess)
  p.set('Foot'+k,rx(pitch))
  p.set('Toe'+k,rx(pitch+flex))


def support(p,k,j,ahead,pitch,flex,width=.11):
  # Contact is the midpoint of Kai's two marked Ball pads on the outsole.
  step(p,k,j,target(k,j,ahead,pitch,flex,width),pitch,flex)


def stream(p,chest,head,power,t,wind,tired=0):
  # The bound root turns little. The centre catches up before the ends.
  clasp=head@rx(-power*.78+.72*sin(t-.24))
  p.set('Clasp',clasp)
  crest=clasp@rx(-1.51*wind+2.44*power*sin(t-.91))@rz(1.47*cos(.5*t))
  p.set('Crest',crest)
  p.set('Fall',crest@rx(-4.3*wind+3.74*power*sin(t-1.67)))
  for k,j in SIDES:
    p.set('Roll'+k,crest@rx(-3.9*wind+3.41*power*sin(t-1.43+j*.31))@ry(j*1.34))
    q=head
    for i,name in enumerate(['Button','Coil','Spring','End']):
      q=q@rx((2.46+1.23*i)*wind+2.44*power*sin(t-.19-.62*i+j*.19))@ry(-j*wind*.91)
      p.set(name+k,q)
    p.set('Strap'+k,chest@rx(-.39*wind+.36*power*sin(t-.61+j*.48)+tired*.59))
    p.set('Tail'+k,p.rotation('Pelvis')@rx(1.37*wind+1.31*power*sin(t-.78+j*.51))@ry(j*.82*wind))


def stride(rig,phase,g=HUNT):
  f=phase%100
  u=f*pi*.02
  force=g.power
  lateral=cos(u-.76)
  rotation=cos(u+.97)
  meet=g.opponent
  fatigue=g.tired
  stagger=sin(u-.3)
  pitch=g.tilt+.84*fatigue*stagger
  z=MASS(f%50)[0]
  height=blend(force,.983+(z-.981)*.49,z)-g.drop
  p=Pose(rig,point(.021*lateral-.013*meet,.014+.014*force,height))
  p.set('Pelvis',rz((-5.1-3.4*force)*rotation)@rx(4.73+2.65*force)@ry(3.6*lateral))
  twist=(8.47+5.62*force-2.87*fatigue)*rotation+meet*5.82
  lift=cos(2*u-1.15)
  p.set('Core',rx(g.tilt*.803+1.66*lift)@rz(.26*twist)@ry(.8*lateral))
  chest=rx(pitch+1.73*lift)@rz(twist)@ry(-2.56*lateral-3.11*meet)
  p.set('Rib',chest)
  p.set('Neck',rx(g.tilt*.56+.97*lift)@rz(twist*.41))
  head=rx(3.47+pitch*.21+.65*lift+5.77*fatigue)@rz(1.48*rotation+11.31*meet)@ry(-.84*lateral)
  p.set('Head',head)
  stream(p,chest,head,force,2*u,.26+.74*force,g.tired)
  for k,j in SIDES:
    t=(f+(0 if j==1 else 50))%100
    upper,fore,wide,hand_roll=THROW(t)
    near=1 if meet==j else 0
    raise_arm=near*(1-ease(upper,-11,19))
    arm(p,k,j,chest,upper*g.pump+5.3*near,blend(g.pump,69,fore)+17.9*raise_arm,
        wide+near*5.31+3.74*fatigue,hand_roll-6.31*fatigue,
        .55+.172*force+.04*cos(2*u)-.141*fatigue)
    def loaded(t):
      pitch,flex=PRESS(t)
      mark=.11+(.08-.01*t)*g.stride
      return mark,pitch,flex
    if t<=16:
      support(p,k,j,*loaded(t))
    else:
      x,h,pitch,flex=FLIGHT(t)
      x=blend(force,x*.461-.014,x)
      h=blend(force,.15+(h-.15)*.45,h)
      pitch=blend(force,pitch*.73,pitch)
      if t<25 or t>90:
        at=16 if t<25 else 0
        mark,a,b=loaded(at)
        goal=target(k,j,mark,a,b)
        base=FLIGHT(16 if t<25 else 100)
        taper=ease(t,25,16) if t<25 else ease(t,90,100)
        x+=taper*(-goal.y-blend(force,base[0]*.461-.014,base[0]))
        h+=taper*(goal.z-blend(force,.15+(base[1]-.15)*.45,base[1]))
        pitch+=taper*(a-blend(force,base[2]*.73,base[2]))
        flex+=taper*(b-base[3])
      opening=j*(.11+.021*sin(pi*(t-16)/84))
      step(p,k,j,point(opening,x,h),pitch,flex)
  return p
