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
LINE=Rows([(0,50.34),(.14,47.15),(.26,56.27),(.31,66.59),(.391,73.48),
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
  edge=rows[-1]
  for t in (.37,1.):
    across=[]
    for x,y,z in edge:
      across.append((x*(1-.22*t),y-8.32*t,z*(1-.44*t)))
      shades.append(colour(DEEP))
    rows.append(across)
  cap=weave(c,'Fir',rows,patina(),circ=True)
  streak(cap,shades)
  border(c,cap,.718,DEEP)


def centre():
  from strand import lock
  c=unit('M Heart')
  lock(c,'Arrow',[
    (0,-.4,11.4,2.8,1.2,.82,0),(.126,-.84,13.69,22.73,5.76,2.91,0),
    (.281,-.97,23.71,42.32,10.21,4.17,0),(.452,-.74,39.7,54.61,14.32,5.83,0),
    (.62,-.23,57.34,57.26,14.78,6.21,0),(.78,.52,69.41,56.89,9.91,4.91,0),
    (.911,1.1,77.57,53.28,4.35,1.66,0),(1,1.34,84.22,52.26,.12,.21,0)],
    spark=.517,tilt=-.016,weight=.6,rows=64,slices=40)


def arch():
  from strand import lock
  c=unit('N Parting')
  for k,j in BOTH:
    lock(c,'Bank '+k,[
      (0,1.73*j,11.1,-6.31,1.34,1.29,2*j),
      (.145,4.42*j,12.66,15.31,6.89,3.42,10*j),
      (.31,11.4*j,19.71,33.7,10.92,5.04,17*j),
      (.51,19.67*j,31.1,44.97,11.73,6.61,22*j),
      (.667,27.1*j,42.28,47.81,11.12,6.41,25*j),
      (.837,34.56*j,54.4,43.13,8.12,5.91,32*j),
      (.94,38.76*j,64.24,35.4,3.96,4.18,43*j),
      (1,41.81*j,72.49,25.83,.1,.42,55*j)],tilt=j*.031,spark=.535,weight=.43)


def sliver():
  from strand import lock
  c=unit('O Needle')
  for k,j in BOTH:
    lock(c,'Blade '+k,[(0,5*j,15.1,22.84,1.72,.71,0),
         (.29,10.45*j,24.91,44.82,4.31,2.21,9*j),
         (.54,14.17*j,38.49,54.04,4.92,3.47,18*j),
         (.83,12.96*j,61.52,54.72,2.47,2.13,14*j),
         (1,7.87*j,76.66+j*1.22,52.32,.073,.15,5*j)],
         tilt=-j*.071,weight=.286,spark=.439)


def mint():
  from strand import lock
  c=unit('P Mint')
  for k,j in BOTH:
    lock(c,'Mint '+k,[
      (0,j*2.17,16.64,-8.53,1.37,1.26,36*j),
      (.089,j*19.97,18.09,4.82,7.19,3.52,39*j),
      (.199,j*34.91,28.91,19.73,10.06,5.43,51*j),
      (.303,j*42.64,44.29,21.41,10.56,6.12,59*j),
      (.44,j*43.34,67.77,22.4,8.41,5.73,56*j),
      (.552,j*42.37,84.28,22.64,7.14,5.23,45*j),
      (.719,j*40.29,109.01,22.1,5.68,4.11,38*j),
      (.916,j*34.28,139.83,21.41,3.06,2.36,36*j),
      (1,j*29.35,153.62,25.22,.049,.14,26*j)],
      spark=.246,tilt=j*.052,fade=True,weight=.525,temple=k,rows=64)
