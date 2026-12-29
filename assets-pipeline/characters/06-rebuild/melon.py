"""Frontal half-width, profile temple, nose plane and nape of the source drawing."""
from math import cos,sin,exp,pi,sqrt
from tracing import Rows,mix,unit,span,weave,TAU,ramp,border
from colours import dye,layer

DERMIS='#FFBC88'
TAN='#DD8659'
INK='#54261D'
# The last narrow rows turn toward the tip of the chin, not the centre of the neck.
OUTLINE=Rows([
  (14.06,.11,-5,-4.8,-5.2),(15.45,10.73,-5,5.,-19.),
  (19,20.11,-4.24,16.42,-31.1),(25,29.63,-3.71,27.6,-42.9),
  (37,39.4,-3.38,40.3,-53.31),(54,44.74,-2.32,47.61,-57.37),
  (65,45.29,-.16,49.47,-57.82),(76,44.82,.27,48.87,-55.83),
  (84,44.31,1.84,47.29,-53.34),(91,43.71,3.83,47.64,-49.7),
  (98,42.76,6.36,48.46,-43.21),(103,41.46,8.86,48.13,-35.42),
  (108,39.62,11.41,47.58,-24.04),(113,36.28,15.36,47.96,-10.48),
  (119,30.42,21.98,46.51,4.92),(125,22.56,30.19,45.42,18.49),
  (131,13.07,36.69,45.64,26.95),(135,6.77,39.12,44.5,33.73),
  (137.55,2.29,40.14,42.81,37.8),(138.12,.1,40.68,40.79,40.62)])
PROFILE=Rows([(62,0,5),(73,.78,5.63),(81,2.37,4.77),(87,3.18,4.27),
              (93,5.26,4.74),(98.91,7.71,4.02),(100.76,7.95,3.79),
              (102.97,5.96,3.66),(106.31,1.24,3.07),(109.53,0,3)])
# Short, soft lip ridge. Keep the mouth line distinct in all views.
LIP=Rows([(107,0),(111,.12),(114.1,.37),(115.86,.015),(118.36,.33),(121.4,0)])


def hill(d,r):
  return exp(-(d/r)**2)


def move(y,drop):
  return y+drop*ramp(104.,135,y)


def roundness(x,y,c,base,tip):
  if c<=0:
    return base
  z=mix(base,tip,c*(1+.38*(1-c)))
  rise,w=PROFILE(y)
  # Turn the muzzle gradually back into both cheeks. The line then has
  # perspective in profile without translating it toward the camera.
  corner=4.91*(1-hill(x,12.94))*hill(y-115.3,9.27)*hill(x,31)
  return z+c*(rise*hill(x,w)-corner+.92*hill(abs(x)-22,12)*hill(y-98,7)
             +LIP(y)[0]*hill(x,10)-.84*hill(abs(x)-20,13.7)*hill(y-82.5,7.4))


def face(x,y):
  width,base,tip,_=OUTLINE(y)
  return roundness(x,y,sqrt(max(0.,1-(x/width)**2)),base,tip)


def level(y,q,drop):
  under=ramp(80.,116.,y)*ramp(139.,122.,y)
  return move(y,drop)-under*ramp(.92,.65,q)*(1-q)*2.34


def surface(x,y,h=.0,drop=0.):
  w,base,tip,_=OUTLINE(y)
  q=sqrt(max(0.,1-(x/w)**2))
  return x,level(y,q,drop),roundness(x,y,q,base,tip)+h


def cranium(drop):
  c=unit('A Plane')
  lines=[]
  soft=[]
  levels=[14.06,14.31,14.79]+[mix(15.45,137.55,t) for t in span(157)]+[137.95,138.12]
  for y in levels:
    width,ear,brow,nape=OUTLINE(y)
    row=[]
    for s in span(176,True):
      phase=TAU*s
      x=width*sin(phase)
      q=cos(phase)
      z=roundness(x,y,q,ear,brow) if q>=0 else mix(ear,nape,-q)
      # Let the nape climb while the cheek continues into a forward chin.
      row.append((x,level(y,q,drop),z))
      high=ramp(-.12,.5,q)*ramp(26,64,y)
      chin=ramp(139,132,y)
      lit=(.53+.47*ramp(.05,.74,q))*high*chin
      soft.append((lit,lit,lit,1.))
    lines.append(row)
  skin=weave(c,'Apricot',lines,dye(DERMIS,TAN,'brow'),circ=True)
  layer(skin,'FaceLight',soft)
  border(c,skin,.586,INK)
