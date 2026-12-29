"""08A. Match the outline on the front and the jaw in true profile separately."""
from math import sin,cos,tau
from grid08 import Rail,mix,fraction,gate,spot,group,steps,fabric,lining
from tint08 import cell,field,tints,rgb

# row, half breadth, forehead/cheek, widest depth, nape
BOUNDS=Rail(
  (16.8,.31,-3.7,-4.,-4.3),(20.,18.7,16.,-4.3,-25.4),
  (30.,34.8,37.8,-5.9,-44.3),(43.,45.5,51.4,-7.8,-54.82),
  (61.,52.3,59.26,-8.2,-61.3),(74.,52.6,60.43,-8.4,-61.7),
  (86.,51.3,57.48,-6.2,-60.1),(95.,49.7,56.56,-3.7,-56.4),
  (105.,46.54,59.73,1.1,-52.),(112.,43.74,60.19,6.8,-46.),
  (119.,40.21,60.42,13.7,-36.),(125.,35.66,60.67,19.3,-24.),
  (132.,29.03,59.31,26.84,-9.61),(137.,22.64,57.6,33.45,4.17),
  (143.,13.7,56.84,40.94,21.75),(147.,6.74,55.7,46.3,35.24),
  (149.12,2.24,53.84,49.2,44.59),(149.65,.09,49.97,49.72,49.6))
BRIDGE=Rail((82.,.0),(95.,.83),(101.,2.87),(104.76,6.56),(107.3,10.45),
            (108.4,10.11),(112.,7.24),(117.,5.32),(121.,4.7),(124.,2.63),
            (127.,1.77),(128.1,.96),(129.43,1.44),(132.,.31),(136.,.0))


def plane(x,t,browDepth,side,width):
  u=fraction(abs(x)/width)
  exponent=2.+.33*gate(t,44.,85.)-.266*gate(t,105.,136.)
  cheek=side+(browDepth-side)*max(.0,1.-u**exponent)**.546
  bridge=BRIDGE(t)[0]*spot(x,4.79+2.1*gate(t,112.,130.))
  orbit=2.38*spot(abs(x)-23.,16.3)*spot(t-93.15,9.36)
  lower=.98*spot(t-112.,12.2)*spot(abs(x)-26.,9.51)
  smile=.94*spot(t-127.05,6.74)*spot(x,12.3)
  # The line is almost horizontal in front. Turn the corners around the cheek
  # so that the same stroke also reads from the side.
  turn=2.9*(1.-spot(x,5.6))*spot(t-129.3,4.6)*spot(x,23.)
  return cheek+bridge-orbit+lower+smile-turn


def pull(x,t,d,opening):
  lower=gate(t,115.,145.)*gate(d,4.,43.)*opening
  return x,t+6.34*lower,d-1.83*lower


def surface(x,t,r=.0,jaw=.0):
  w,f,s,_=BOUNDS(t)
  return pull(x,t,plane(x,t,f,s,w)+r,jaw)


def colour(x,t,z):
  pale=spot(x,37.9)*spot(t-105.,47.)
  warm=spot(abs(x)-28.,12.4)*spot(t-104.7,5.64)
  skin=mix(AMBER,LIGHT,.913*pale)
  skin=mix(skin,FLUSH,.49*warm)
  mask=gate(z,6.8,38.)*(.62+.36*gate(t,77.,86.))
  return skin,mix(SHADE,skin,.14+.23*pale),mask


AMBER,LIGHT,FLUSH,SHADE=map(rgb,['#F59A6C','#FFB682','#FC6D61','#B65941'])


def draw(jaw):
  block=group('A','Jaw')
  rings=[]
  light=[]
  dark=[]
  mask=[]
  for q in steps(119):
    t=mix(16.8,149.65,q)
    w,f,s,b=BOUNDS(t)
    ring=[]
    for h in steps(160,False):
      a=tau*h
      x=w*sin(a)
      z=plane(x,t,f,s,w) if cos(a)>=0 else s+(s-b)*cos(a)
      ring.append(pull(x,t,z,jaw))
      day,night,level=colour(x,t,z)
      light.append(day)
      dark.append(night)
      mask.append(level)
    rings.append(ring)
  skin=fabric(block,'Amber',rings,cell('#FFA678','#B65941','head'),loop=True)
  tints(skin,light,dark)
  field(skin,'FaceLight',mask)
  lining(block,skin,lambda x,t,d:(.46+.34*gate(t,88.,134.))*(1.-.93*spot(x,9.)*spot(t-108.,11.)))
