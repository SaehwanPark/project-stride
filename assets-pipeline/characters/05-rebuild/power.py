"""05V. Neck, collarbones and scapulae. The upper torso anchors the race singlet."""
from math import pi,sin,cos,acos,exp,sqrt
from marks import Rail,even,piece,cloth,keyline,blend,ease,soft
from lacquer import paint,tone,stroke

SKIN='#B9673F'
SHADE='#7E3824'
EDGE='#401911'
# Row / lateral radius / centre depth / front / back / section exponent.
GIRDLE=Rail([
  (138,21.21,-1.7,30.12,-19.92,.99),(151,23.32,-.56,31.13,-22.61,.948),
  (169,23.84,1.14,28.98,-25,.924),(181,24.36,.79,28.32,-26.17,.939),
  (188,26.74,.62,29.17,-27.31,.94),(193,34.17,.34,30.16,-28.63,.95),
  (199,49.98,-1.17,32.46,-30.61,.954),(206,68.77,-4.11,34.64,-32.91,.86),
  (213,81.11,-5.36,37.15,-35.62,.838),(221,88.31,-6.14,40.17,-38.94,.857),
  (233,89.12,-6.84,45.74,-41.01,.841),(249,81.17,-7.32,55.64,-41.91,.878),
  (265,69.83,-4.34,65.7,-40.68,.866),(276,66.41,1.34,69.81,-36.99,.853),
  (284,58.11,4.55,65.5,-30.42,.89)])


def detail(x,y,q):
  a=abs(x)
  if q>0:
    neck=1.69*exp(-((a-17.21+(y-170)*.256)/4.4)**2-((y-180)/24)**2)
    collar=1.46*exp(-((y-210+.16*a)/2.61)**2-((a-27)/22)**2)
    dip=1.24*exp(-(x/6)**2-((y-207)/6.78)**2)
    return (neck+collar-dip)*q
  blades=4.11*exp(-((a-41.3)/18.41)**2-((y-240)/26.9)**2)
  return (blades-2.19*exp(-(x/8.4)**2))*q


def chest(a,y):
  w,z,fore,aft,degree=GIRDLE(y)
  q=cos(a)
  x=w*sin(a)
  return x,y,z+abs(q)**degree*((fore if q>0 else aft)-z)+detail(x,y,q)


def neck():
  c=piece('V Collar')
  rows=[[chest(2*pi*i/106,138+t*146) for i in range(106)] for t in even(103)]
  o=cloth(c,'Mantle',rows,paint(SKIN,SHADE,'brush'),inward=True,wrap=True,seal=True)
  def pigment(i,k,p):
    x,y,z=p
    shade=ease(z,4,25)*ease(y,193-abs(x)*.75,183-abs(x)*.75)
    value=detail(x,y,cos(2*pi*k/106))
    shadow=1-ease(value,-.93,.11)
    lit=tone(SKIN).lerp(tone('#D9874F'),.57*ease(value,.64,1.96))
    lit=lit.lerp(tone('#883A22'),max(shade,shadow*.47))
    return lit,tone(SHADE).lerp(tone('#602518'),shade)
  stroke(o,rows,pigment)
  keyline(c,o,.693,EDGE)
