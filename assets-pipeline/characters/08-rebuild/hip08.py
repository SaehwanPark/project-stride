"""08H0. Continuous waist to separated legs on the front and back centre line."""
from math import pi,sin,cos
from grid08 import BOTH,group,fabric,lining,mix,steps,spot,power,gate,Rail
from tint08 import cell

HIP=Rail((364.,60.93,67.33,-17.35,14.91),(380.,68.48,68.82,-28.71,14.3),
         (401.,80.83,70.84,-45.3,10.13),(417.,88.16,71.31,-56.85,6.25),
         (438.,96.11,70.32,-63.2,4.47),(451.,101.3,70.44,-63.6,4.44),
         (467.,106.94,74.12,-60.1,7.17),(479.,110.51,76.94,-54.8,11.46),
         (494.,112.27,78.3,-43.59,16.33),(515.,112.91,79.8,-41.78,18.57),
         (534.,113.3,78.93,-40.1,19.03),(553.,113.62,77.9,-37.2,19.96),
         (570.,112.2,76.74,-35.11,20.47))

INSIDE=Rail((481.7,.0),(485.,2.78),(490.,4.69),(502.,5.3),
            (517.,6.16),(533.,8.81),(554.,14.4),(570.,18.9))


def at(a,t,ease=.0):
  # a runs medial -> anterior -> lateral -> posterior -> medial. Vary the
  # sweep from a half circle to a whole circle. Hold the outer seam fixed.
  w,front,back,center=HIP(t)
  w+=ease
  m=gate(t,410.54,482.)
  span=mix(.5,1.,m)
  k=sin(m*pi*.5)
  side=pi*.5+span*(a-pi*.5)
  x0=INSIDE(t)[0]
  arc=(w-x0)/(1.+k)
  x=w-arc+sin(side)*arc
  opening=gate(t,420. if a>pi*.5 else 444.,482.)
  d=cos(side)
  # Cloth spans the front of the pelvis before folding under the thighs.
  cover=cos(.5*a+pi*.25)
  d=mix(cover,d,opening)
  depth=center+power(d,.941)*((front-center+ease) if d>=0. else (center-back+ease))
  depth-=.97*spot(x,4.2)*gate(t,464.,419.)*d
  return x,t,depth


def length(a):
  return 541.7-7.21*sin(a)-1.37*cos(a)


def draw():
  c=group('H0','Practice shorts')
  for k,j in BOTH:
    shell=[]
    for r in steps(76):
      row=[]
      for u in steps(76):
        a=pi*(2.*u-.5)
        t=mix(371.,length(a),r)
        x,t,d=at(a,t)
        row.append((x*j,t,d))
      shell.append(row)
    half=fabric(c,'Bike '+k,shell,cell('#473847','#2F1F34'),
                inside=j<0,side08=k,practice=True)
    lining(c,half,.914)
