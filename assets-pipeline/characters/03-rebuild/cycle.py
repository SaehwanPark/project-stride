"""A runner holding pace through a pack. Time zero is the left forefoot catch.

The pace study places consecutive strikes 2.06 m apart. The ball travels
back 4.12 m per full cycle in local space while pressure is on it.
"""
from math import cos,pi,sin
from balance import trunk
from drafting import Curve,SIDE,ease,mix
from limbs import coast,foot,swing
from trailing import follow

# Height of the pelvis, forward inclination of the upper ribs, head pitch.
LOAD=Curve([
  (0,.86,22.3,5.42),(.064,.843,24.72,5.89),(.1,.836,25.74,5.63),
  (.146,.841,25.36,5.21),(.197,.86,24.44,4.26),
  (.242,.886,23.83,3.87),(.324,.904,22.26,4.14),
  (.38,.899,21.26,4.67),(.435,.882,21.19,5.11),(.5,.86,22.3,5.42)
])
# Turn from a quiet foot into the last push under the first metatarsal.
ROLL=Curve([(0,3.2,0),(.035,1.81,0),(.076,.9,0),(.105,4,0),
            (.145,19.7,0),(.17,36.8,1.1),(.189,51.1,6.43),(.2,59.2,11.8)])
# Following ankle path. Unfold into the catch, then rake down and back.
# Each row is forward position, height, foot pitch and toe hinge.
FREE=Curve([
 (.2,-.34745,.19,59.2,-47.4),(.231,-.431,.254,76.7,-24.8),
 (.281,-.553,.386,88,-8),(.324,-.581,.511,93,-4),
 (.389,-.532,.632,94,0),(.445,-.438,.677,88,0),(.503,-.311,.681,76,-3),
 (.557,-.172,.665,62,-4),(.622,-.043,.607,46,-3),
 (.681,.053,.517,28,-2),(.725,.151,.448,17,0),
 (.791,.299,.376,6,0),(.844,.399,.302,-2,0),
 (.895,.445,.237,-5.21,1.78),(.936,.434,.193,-2.11,1.69),
 (.966,.415,.177,1.54,-.43),(.984,.381,.155,3.58,-2.33),
 (1,.32664,.14868,3.2,-3.2)
])
# Upper arm and forearm pitch measured from the vertical down direction.
# Let the rear wrist continue moving after the elbow has reversed.
SWING=Curve([
 (0,38,-34,13.3,-2.3,15),(.077,9,-70,14,-2,16),
 (.147,-18,-103,13.94,8.1,18),(.213,-38.2,-123.3,11.7,14,13),
 (.293,-46.2,-130.6,8.65,17.2,9),(.351,-45,-132.8,7.87,16.1,8),
 (.42,-36.7,-126,9,13,11),(.496,-21.46,-108.32,12.4,9.66,14),
 (.577,11,-72.13,15.2,-2,17),(.639,37.6,-35.5,16.1,-3,20),
 (.714,64.67,6.56,13.14,-1,22),(.788,79.62,30.88,10.65,1.29,18),
 (.844,81.36,37.41,10.41,1.79,17),(.9,73.87,22.36,11.82,1.2,18),
 (.951,57.7,-6.58,12.94,-1,17),(1,38,-34,13.3,-2.3,15)
])


def contact(p,side,t):
  outside=.11
  pitch,toe=ROLL(t)
  return foot(p,side,(outside,.4396-4.12*t),pitch,toe,.00084+.00315*ease(.175,.2,t))


def flight(p,side,t):
  distance,h,turn,hinge=FREE(t)
  x=.10466+.009*sin(pi*(t-.2)/.8)-.021*ease(.38,.66,t)*ease(.932,.81,t)
  return coast(p,side,x,distance,h,turn,hinge)


def alternate(p,side,t):
  back,fore,flare,cross,roll=SWING(t)
  belt=ease(9,35,back)*ease(80,59,back)
  flare+=7.14*belt
  cross-=9.65*belt
  if side=='L':
    # Watch side stays fractionally wider as it falls past the ribs.
    flare+=2.6*ease(60,13,abs(back))
    cross-=2.16
  swing(p,side,back,fore,flare,cross,roll,.65+.1*sin(pi*t)**2)


def pace(rig,t):
  v=t%1
  high,tilt,nod=LOAD(v%.5)
  beat=2*pi*(v-.094)
  yaw=11.74*cos(2*pi*(v+.163))
  p=trunk(rig,(.012*cos(beat),-.002,high),tilt,yaw,-2.5*cos(beat),nod,
          .79*sin(2*pi*(v-.165)))
  for side,j in SIDE.items():
    k=(v+(0 if j>0 else .5))%1
    error=contact(p,side,k) if k<=.2 else flight(p,side,k)
    if error>.0006:
      print('REACH',side,round(k,4),round(error*1000,2))
    alternate(p,side,k)
  return follow(p,v,.908)
