"""Lead with a shoulder up the hill. Recover the opposite hand below the cheek."""
from math import sin,cos,asin,degrees
from track_tools.puppet import Pose,point,rx,ry,rz
from mountain import Stroke,LR,FULL,lerp,ease,shade
from grip import RAYS
from trailroll import legs

CENTER=Stroke((.0,.883),(.056,.86),(.084,.866),(.16,.916),
              (.204,.936),(.329,.954),(.412,.91),(.487,.885),(.5,.883))
HAND=Stroke((.0,51.,111.),(.09,19.,104.),(.199,-16.,89.),
            (.322,-41.,79.),(.398,-44.1,72.),(.47,-36.,79.),
            (.55,-17.,83.),(.673,22.,93.),(.792,57.,107.),
            (.868,69.,117.),(.933,65.5,116.),(1.,51.,111.))


def setup(rig,root):
  pose=Pose(rig,root)
  pose.reach=.0
  pose.low={}
  return pose


def spine(pose,pelvis,rib,head):
  pose.set('Pelvis',pelvis)
  pose.set('Centre',pelvis.slerp(rib,.63))
  pose.set('Rib',rib)
  pose.set('Neck',rib.slerp(head,.51))
  pose.set('Head',head)


def close(pose,k,j,t,curl):
  palm=pose.rotation('Hand'+k)
  for i,name in enumerate(RAYS):
    u=curl*(.946+.038*i)
    for link in range(3):
      n=name+str(link)+k
      if name=='Thumb':
        q=rx(-27.*u)@ry(j*(19.,35.,49.)[link]*u)@rz(j*13.5*u)
      else:
        fold=(36.,86.,116.)[link]+(i-2.)*3.4
        q=rz(17.*j)@ry(j*u*fold)@rz(-17.*j)
      pose.set(n,palm@q)


def reach(pose,k,j,up,angle,abduct,across,curl,shoulder,carve=.0):
  rib=pose.rotation('Rib')
  pose.set('Clavicle'+k,rib@ry(-j*carve)@rz(-j*shoulder))
  lower=up+angle-180.
  pose.line('Upper'+k,rx(up)@ry(-j*abduct))
  # The fingers curl toward the leg. Bring the elbow around the hips
  # before narrowing the arm on the way to the chest.
  below=ease(up,-25.,17.)
  target=.226+.041*below
  open_side=(pose.origin('Lower'+k).x*j-target)/pose.rest('Lower'+k).length
  pass_angle=degrees(asin(min(.55,max(-.316,open_side))))
  across=lerp(across,min(across,pass_angle),ease(up,-26.,6.))
  pose.line('Lower'+k,rx(lower)@ry(j*across))
  pose.line('Hand'+k,rx(lower+8.2)@ry(j*(across-6.4))@rz(-j*11.7))
  close(pose,k,j,up,curl)


def pump(pose,k,j,t,way):
  up,inside=HAND(t)
  speed=way.speed
  front=ease(up,19.,-36.)
  post=way.hill*front
  fight=max(0.,j*way.duel)
  wheel=sin(FULL*(t-.071))
  up=lerp(13.,up,.57+.43*speed)-3.74*post+2.68*way.tired
  up+=7.71*way.braking+5.61*way.leap*wheel
  if fight:
    up=lerp(up,-25.,.29+.31*front)
  rear=ease(up,16.,62.)
  up+=4.7*speed*rear
  inside+=4.25*speed*rear
  inside+=6.*way.tired+14.*way.braking+9.*post+10.7*way.leap
  spread=11.4+8.*(1.-front)+3.52*way.leap-3.4*fight
  back=4.7+10.6*front+5.2*fight
  load=wheel*(5.+2.82*speed)+post*4.9+fight*11.1
  high=2.91*wheel+8.16*post+fight*7.35
  curl=.79+.074*wheel+.051*way.hill-.33*way.tired-.16*way.braking
  reach(pose,k,j,up,inside,spread,back,curl,load,high)


def settle(pose,t,pace,bob,load,stop=.0,clear=.0):
  head=pose.rotation('Head')
  for k,j in LR:
    phase=t+(.5 if j<0 else 0.)
    a=FULL*phase
    wind=pace*(1.-stop)
    # Each long braid turns near the ear and flexes at the middle.
    sweep=wind*(13.+4.4*sin(2.*a-.24)+4.71*sin(a+.48))
    bend=wind*(10.+5.74*sin(2.*a-1.63)+6.71*sin(a-.33))
    tip=wind*(12.+8.3*sin(2.*a-2.69)+6.13*sin(a-1.07))
    play=2.08*bob+stop*4.2
    plait=rx(sweep+play)@ry(-j*(5.6*wind+load*.61+play+clear*(13.8 if j>0 else 1.)))
    tail=rx(bend)@ry(j*3.41*sin(a)*wind)
    pose.set('Plait'+k,head@plait)
    pose.set('Braid'+k,head@plait@tail)
    pose.set('Acorn'+k,head@plait@tail@rx(tip+2.*play)@rz(j*tip*.41))
    for part,factor in [('Fore',.28),('Hook',.56),('Flare',.85)]:
      pose.set(part+k,head@rx(factor*(bend-.27*tip+play))@ry(-j*factor*3.45*pace))
    hip=pose.rotation('Thigh'+k)
    lift=pace*(.5+.5*sin(a-2.88))
    pose.set('Vent'+k,hip@ry(-j*(2.1*wind+6.3*lift))@rx(-3.7*lift))
    pose.set('Hem'+k,hip@rx(-6.44*lift)@ry(-j*1.7*wind))
    pose.set('Side'+k,pose.rotation('Centre')@ry(j*pace*3.7*cos(a-.48)))


def run(rig,feet,way,t):
  a=FULL*t
  push=sin(a+.592)
  speed=way.speed
  roll=cos(a-.62)
  h=CENTER(t%.5)[0]+(.016*(1.-speed))-.012*way.hill+.012*way.braking
  root=point(.0165*roll-.014*way.duel,(.032*speed+.003)+.021*cos(2.*a+.18),h)
  pose=setup(rig,root)
  pelvis=rx(5.1+2.3*way.hill)@rz((-5.5-3.1*speed)*cos(a+1.13))@ry(-3.91*roll)
  tilt=way.pitch+2.1*sin(2.*a+.38)
  rib=rz((8.7+3.6*speed)*cos(a+.83)-5.3*way.duel)@ry(2.42*roll-5.84*way.duel)@rx(tilt)
  gaze=rx(5.2+.11*tilt-4.27*way.hill+3.4*way.tired+1.24*sin(2.*a-.73))
  spine(pose,pelvis,rib,rz(5.84*way.duel-1.38*push)@ry(-1.26*roll)@gaze)
  legs(pose,feet,way,t)
  for k,j in LR:pump(pose,k,j,(t+(.5 if j<0 else 0.))%1.,way)
  settle(pose,t,.48+.52*speed,sin(2.*a-.21),way.hill)
  return pose
