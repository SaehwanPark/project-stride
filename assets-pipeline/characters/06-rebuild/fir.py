"""Dark underlayer and the centre part. Coordinates from the 06 hair study."""
from math import cos,sin,atan2,acos,pi,exp
from mathutils import Vector
from tracing import Rows,span,mix,ramp,TAU,unit,weave,border,BOTH
from colours import colour,dye,gradient

DEEP='#101B12'
def patina():
  return dye('#354621','#182B1D','ramp')

# frontal breadth / towards the temples / fringe / rear
CROWN=Rows([(10.16,.77,-1,.51,-2.52),(11.04,11.,-.6,8.14,-15.84),
            (14.9,22.61,.21,25.03,-30.38),(21.27,33.48,.46,36.89,-44.59),
            (31.54,43.28,.49,46.98,-56.61),(45.14,50.15,-1.06,53.73,-63.29),
            (57.62,52.26,-1.8,55.17,-66.78),(69.79,51.54,-2.29,55.68,-67.36),
            (77.92,49.77,-2.94,53.22,-65.61),(87.,47.26,-5.12,51.62,-63.11),
            (96.14,44.19,-6.,42.31,-58.79),(107.51,35.61,-10.32,29.32,-48.35),
            (116.84,26.5,-12.87,19.08,-37.52),(124.25,16.86,-11.73,4.76,-26.48)])
LINE=Rows([(0,50.34),(.14,47.15),(.26,49.29),(.31,62.59),(.391,73.48),
           (.461,76.02),(.51,75.96),(.583,79.82),(.627,93.31),(.761,108.21),
           (.874,114.19),(.931,111.84),(1,115.1)])


def cover(az,y,pad=0.):
  q=cos(az)
  rx,mid,front,back=CROWN(y)
  z=(front-mid)*(1+.109*(1-q)) if q>0 else mid-back
  return Vector(((rx+pad)*sin(az),y,mid+(z+pad)*q))


def streak(o,blot):
  gradient(o,[(p,mix(p,colour('#071810'),.51)) for p in blot])


def base():
  c=unit('L Tucked')
  rows=[]
  shades=[]
  for t in span(63):
    row=[]
    for a in span(128,True):
      az=a*TAU
      y=mix(10.16,LINE(min(a*2,2-a*2))[0],t**1.57)
      part=abs(sin(az))
      groove=(1-ramp(.004,.042,part))*ramp(10,24,y)
      rib=.11*cos(az*18+.63*t)
      point=cover(az,y,rib-.512*groove)
      row.append(point)
      band=1-ramp(37,96,y)
      day=mix(colour('#1A321C'),colour('#455B29'),.79*band+.085*cos(19*az+1.23*t))
      shades.append(mix(day,colour(DEEP),groove*.79))
    rows.append(row)
  cap=weave(c,'Fir',rows,patina(),circ=True)
  streak(cap,shades)
  border(c,cap,.718,DEEP)
