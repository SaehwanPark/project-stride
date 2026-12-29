"""05 A. Rounded forehead and angular ramus, turning into a short chin at y=175."""
from math import sin,cos,pi,exp,sqrt
from marks import Rail,ease,blend,piece,even,cloth,keyline
from lacquer import paint,tint

# row, half breadth, depth at maximum width, brow or mouth plane, occiput, curvature
BONE=Rail([
 (67,.44,2,2.63,1.42,1),(69,10.84,4,16,-9,1),(74,19.37,7,29,-22,.96),
 (81,25.03,8,40,-29,.89),(91,30.76,7,45.04,-32.72,.87),
 (103,33.68,6.25,47.22,-34.41,.81),(110,34.69,5.21,47.88,-34.1,.72),
 (119,34.57,6.11,46.22,-31.59,.693),(124,34.38,7.52,46.75,-29.12,.708),
 (131,34.62,11.8,47.9,-24.83,.666),(137,34.1,14.71,47.94,-18.52,.731),
 (143,32.59,16.23,48.41,-12.71,.757),(149,30.81,17.39,47.61,-6.53,.775),
 (154,27.34,20.51,46.27,.49,.825),(159,22.07,23.04,46.03,7.8,.869),
 (163,17.53,27.19,43.87,13.14,.885),(167,13.46,29.37,42.82,19.31,.94),
 (171,8.72,32.2,42.72,25.73,.983),(174.07,4.49,36.1,41.62,31.51,1),
 (175.17,1.51,38.3,40.22,36.11,1),(175.32,.41,39.1,39.41,38.68,1)])
TIP=Rail([
 (107,0,6),(116,.53,5.19),(122,1.51,4.41),(129,4.27,4.12),(134,7.21,3.93),
 (137.21,8.94,4.14),(138.34,9.08,4.11),(140.32,7.79,4.14),
 (142.6,4.12,4.49),(144.1,1.17,4.6),(145.32,0,5)])


def topography(x,y):
  a=abs(x)
  height,rad=TIP(y)
  nose=height*exp(-(a/rad)**1.92)
  wings=1.1*exp(-((a-3.47)/2.6)**2-((y-141.42)/2.54)**2)
  ridge=.713*exp(-((a-14.4)/10.17)**2-((y-112)/4.45)**2)
  lid=-.49*exp(-((a-16.32)/9.61)**2-((y-121.9)/3.67)**2)
  cheek=1.377*exp(-((a-22.17)/7.11)**2-((y-133.9)/7.92)**2)
  lip=.62*exp(-(a/10.74)**2-((y-150.73)/1.31)**2)
  notch=-.67*exp(-(a/9.3)**2-((y-161.76)/2.41)**2)
  return nose+wings+ridge+lid+cheek+lip+notch


def skin(x,y):
  span,z,fore,_,roundness=BONE(y)
  side=sqrt(max(0,1-(x/span)**2))
  return blend(side**roundness,z,fore)+side*topography(x,y)


def hinge(x,y,z,effort):
  w=ease(y,146,169)*ease(z,2,32)*effort
  return (x*(1-.038*w),y+w*4.86,z-w*2.31)


def draw(pressure):
  c=piece('A Contour')
  bands=[]
  field=[]
  levels=[67+41*t for t in even(25)[:-1]]
  levels+=[108+55*t for t in even(100)[:-1]]
  levels+=[163+12.32*t for t in even(23)]
  for y in levels:
    w,d,fore,occ,curvature=BONE(y)
    ring=[]
    for k in range(156):
      a=2*pi*k/156
      a-=.405*sin(a)
      q=cos(a)
      x=w*sin(a)
      z=skin(x,y) if q>=0 else blend(-q,d,occ)
      ring.append(hinge(x,y,z,pressure))
      # A single soft change across the turning cheek. The projecting
      # mandible needs a wider mask than the vertical temple.
      light=ease(q,-.42,.49)*(.978+.02*ease(y,161,149))
      field.append((light,light,light,1))
    bands.append(ring)
  o=cloth(c,'Terracotta',bands,paint('#B8663B','#7E3722','face'),inward=True,wrap=True,seal=True)
  tint(o,'FaceLight',field)
  rim=keyline(c,o,.683,'#3C180F')
  # Preserve a dark contour outside the two enamel planes in a profile.
  from marks import drawing,UNIT
  for v in rim.data.vertices:
    x,y,z=drawing(v.co)
    v.co.y-=.64*UNIT*ease(z,32,43)*ease(y,143,148)*ease(y,168,161)
