"""Barely closed gloves and a sharp cheek-height exchange on the outside line."""
from grid08 import Rail,gate,mix,spot
from track_tools.puppet import rx,ry,rz

# Absolute world pitches. On the return stroke the elbow drops before
# opening, leaving the thumb clear of the eyes on the high side.
SWING=Rail((-.23,60.,-13.),(-.14,69.,1.),(-.07,64.,-1.),
    (.0,46.,-29.),(.07,17.,-75.),(.147,-11.,-112.),
    (.236,-32.,-133.),(.309,-33.,-151.),(.362,-34.1,-153.6),
    (.418,-33.,-146.),(.483,-22.,-122.),(.557,2.,-91.),
    (.636,31.,-53.),(.77,60.,-13.),(.86,69.,1.),(.93,64.,-1.),
    (1.,46.,-29.),(1.07,17.,-75.))
EASY=Rail((-.156,39.,-47.),(-.048,34.,-57.),(.07,15.,-78.),
    (.269,-8.,-103.),(.366,-13.,-107.),(.448,-10.,-102.),
    (.587,8.,-85.),(.732,30.,-58.),(.844,39.,-47.),
    (.952,34.,-57.),(1.07,15.,-78.))


def fingers(pose,k,j,press):
  palm=pose.rotation('Hand'+k)
  for i,name in enumerate(('Index','Middle','Ring','Little')):
    for n,angle in enumerate((50.+2.9*i,105.+3.1*i,126.+2.7*i),1):
      turn=ry(j*angle*press)
      pose.set(name+str(n)+k,palm@turn)
  for n,(across,over) in enumerate(((9.,18.),(39.,36.),(55.,32.)),1):
    pose.set('Thumb'+str(n)+k,palm@rx(over*press)@ry(j*across*press))


def direct(pose,k,j,upper,lower,away,fold,press,wrist=-3.,roll=-9.,rise=.0):
  collar=pose.rotation('Rib')@rz(j*upper*.146)@ry(-j*rise)
  pose.set('Clavicle'+k,collar)
  pose.line('Arm'+k,rx(upper)@ry(-j*away)@rz(j*roll*.5))
  pose.line('Elbow'+k,rx(lower)@ry(j*fold)@rz(j*roll))
  pose.line('Hand'+k,rx(lower+wrist)@ry(j*(fold*.815))@rz(j*(roll-4.)))
  fingers(pose,k,j,press)


def exchange(pose,k,j,t,u,snap,rival,drag,air=.0):
  a,b=[mix(s,f,u) for s,f in zip(EASY(t),SWING(t))]
  attack=spot(t-.356,.10)
  back=spot(t-.86,.152)
  front=gate(a,19.,-31.)
  crowd=gate(j*rival,.0,.94)
  effort=attack*(snap+.49*crowd)
  a+=3.4*back*snap-1.56*effort+5.2*drag+attack*(2.89*u+3.11*crowd)
  b+=4.7*back*snap-5.41*effort+8.7*drag+attack*(3.3*u+3.82*crowd)
  # The shoulder leads the elbow back. Let the forearm trail the reversal
  # through toe-off, then fold under the shoulder on the way forward.
  drive=u*(1.-air)*(1.-.72*drag)
  def sweep(peak,width):
    return drive*spot((t-peak+.5)%1.-.5,width)
  pull=sweep(.797,.139)
  throw=sweep(.903,.132)
  a+=10.6*pull-4.2*sweep(.084,.10)
  b+=20.5*throw+8.6*sweep(.735,.113)-4.7*sweep(.133,.085)
  low=gate(b,-86.,-52.)*gate(b,4.,-16.)
  away=11.7+5.92*back+2.8*front+4.56*crowd+8.17*low
  fold=1.7+10.67*front+1.48*attack-3.26*crowd-12.65*low
  press=.68+.158*u+.108*effort-.172*drag+.028*back
  direct(pose,k,j,a,b,away+22.*air,fold-8.8*air,press-.328*air,
    -2.1-2.54*attack+5.*sweep(.962,.10)-3.*pull,-8.-7.3*back,2.7*pull+1.16*front+.4*effort-2.1*drag-1.38*crowd*attack)
