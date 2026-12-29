"""05AO/AP. Sprinter's outer sweep, inner teardrop, patella and twin calf heads."""
from math import pi,sin,cos,exp
from marks import Rail,even,piece,cloth,keyline,ease,blend
from lacquer import paint,stroke,tone
from power import EDGE,SKIN,SHADE

# Radius at the hem includes room for the quad. The lower margin slopes inward.
UPPER=Rail([
 (435,42,1,33,49,37),(448,46.67,-1.44,43.59,56.16,46.88),
 (463,49.01,-.36,49.16,63.88,56.73),(486,52.16,-.21,53.14,64.93,60.92),
 (507,56.67,1.77,56.91,63.8,59.71),(528,59.63,2.01,56.36,62.86,57.81),
 (549,61.86,2.41,55.21,62.63,56.22),(575,65.35,2.41,50.43,59.41,52.23),
 (593,67.55,2.01,45.67,55.81,47.19),(618,69.94,1.6,40.63,51.03,43.14),
 (625,70.51,1.41,38.97,48,42)])


def thigh(a,y,j):
  x,z,w,f,b=UPPER(y)
  q=cos(a)
  u=sin(a)
  return j*(x+w*u),y,z+(f if q>0 else b)*q


LOWER=Rail([
 (579,65.8,1.98,46.93,54.9,47.21),(597,67.42,1.81,43.44,52.96,43.49),
 (616,69.53,.93,38.99,48.36,40.34),(633,71.85,-1.17,35.67,45.21,37.03),
 (650,74.01,-3.22,31.34,38.14,31.07),(664,75.98,-4.52,30.17,34.07,29.74),
 (680,79.14,-6.37,29.13,32.1,30.43),(695,82.06,-10.91,29.47,32.41,33.49),
 (708,85.22,-15.31,31.59,31.93,35.48),(729,89.34,-21.36,36.83,33.67,40.41),
 (751,93.14,-25.12,39.31,35.44,41.6),(770,96.8,-28,37.68,34.13,40.17),
 (793,99.37,-29.14,32.26,28.89,31.94),(823,101.03,-30.91,26.17,24.21,26.22),
 (857,103.71,-31.77,20.71,21.28,22.47),(895,105.46,-31.69,16.62,19.01,19.77),
 (916,106.2,-31.14,16.91,18.41,18.13),(929,106.52,-30.46,18.7,19.71,18.24),
 (941,106.7,-29.17,16.33,17.1,17.31)])


def shape(y,a):
  u=sin(a)
  v=cos(a)
  def lobe(at,width,across,breadth):
    return exp(-((y-at)/width)**2-((u-across)/breadth)**2)
  front=ease(v,-.36,.21)
  back=1-front
  inner=lobe(642,19,-.64,.32)
  outer=lobe(629,23,.69,.34)
  cap=lobe(665,14.37,.03,.456)
  pit=lobe(662.6+u*12,16.1,-.52,.177)+lobe(659-u*13,19.91,.661,.197)
  ligament=lobe(680.61,10.8,-.018,.241)
  popliteal=lobe(663-11*u,7.48,.03,.59)
  medial=lobe(747-17*u,32.11,-.53,.498)
  lateral=lobe(736+9.9*u,30.48,.61,.453)
  tendon=lobe(812,71.55,.11,.174)
  shin=lobe(782,82.4,-.212+(y-749)*.00383,.219)
  outer_edge=lobe(733,43,.317,.139)
  r=front*(3.96*cap+1.63*ligament-2.29*pit+2.27*inner+1.69*outer+shin*2.06-outer_edge)
  r+=back*(medial*3.29+lateral*2.69+tendon*2.03-2.93*popliteal)
  shadow=front*(.86*pit+.46*outer_edge)+back*(popliteal*.72+.23*tendon)
  lit=front*(.57*cap+.61*inner+.64*outer+.91*shin)+back*.51*(medial+lateral)
  return r,lit,shadow


def point(y,a,j):
  x,z,w,f,b=LOWER(y)
  delta=shape(y,a)[0]*ease(y,616,626)
  return (j*(x+(w+delta)*sin(a)),y,z+((f if cos(a)>0 else b)+delta)*cos(a))


def build(side,j,code):
  c=piece(code+' Leg '+side)
  angles=[i*2*pi/59 for i in range(59)]
  rows=[[point(579+t*362,a,j) for a in angles] for t in even(161)]
  ob=cloth(c,'Sprinter'+side,rows,paint(SKIN,SHADE,'brush'),wrap=True,seal=True,inward=j>0,leg=side)
  def muscle(i,k,p):
    _,w,s=shape(p[1],angles[k])
    colour=tone(SKIN).lerp(tone('#E39760'),ease(w,.36,.957))
    return colour.lerp(tone('#813117'),s),tone(SHADE).lerp(tone('#5E2512'),s)
  stroke(ob,rows,muscle)
  keyline(c,ob,.74,EDGE)
