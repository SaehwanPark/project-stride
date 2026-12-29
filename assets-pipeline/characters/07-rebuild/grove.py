"""Under the parted fringe, follow the forehead over the ear to two low roots."""
from math import pi,sin,cos
from mountain import part,Stroke,shade,net,trace,sweep,lerp,ease,FULL
from peach import CUT,front
from midsun import paint,hues,tone

BARK='#512314'
BEAN='#351811'
EARTH='#8F492C'
SUN='#AD5531'

# Distances from the part, around to the nape.
EDGE=Stroke((0.,47.),(31.,51.2),(47.,64.),(59.,83.),(67.,94.),
            (79.,84.2),(89.,82.),(104.,91.),(119.,121.),(146.,136.),
            (169.,138.),(180.,130.))
CROWN=Stroke((14.1,.2,-7.,-8.,-8.9),(17.,18.,16.,-7.8,-30.),
             (29.,37.,39.,-8.,-55.),(43.,48.,50.,-9.,-66.),
             (63.,54.,57.,-9.,-72.),(77.,55.,57.,-9.,-73.7),
             (91.,52.,52.,-11.,-72.),(111.,47.,40.,-7.,-66.),
             (125.,39.,29.,-5.,-56.),(141.,28.,15.,-4.,-35.))


def base():
  group=part('K','Orchard')
  rings=[]
  colours=[]
  dark,lit=tone(BARK),tone(EARTH)
  for r in sweep(43):
    row=[]
    for t in sweep(112,True):
      a=FULL*t
      angle=abs(t-round(t))*360.
      end=EDGE(angle)[0]
      y=14.1+(end-14.1)*r*r
      x,fw,m,bw=CROWN(y)
      c=cos(a)
      z=m+(fw-m if c>0 else m-bw)*c
      u=x*sin(a)
      if c>.25 and y>28.:
        z=lerp(z,max(z,front(u,y)+.54),ease(y,28.,44.)*ease(c,.25,.51))
      hem=ease(r,.94,1.)
      u=lerp(u,u*.723,hem)
      z=lerp(z,lerp(m,z,.741),hem)
      row.append((u,y,z))
      pigment=lerp(lit,dark,.35+.43*ease(y,42.,129.)+.15*hem)
      colours.append((pigment,.53*pigment))
    rings.append(row)
  cap=net(group,'Orchard',rings,paint(EARTH,BARK,'wash'),ring=True)
  hues(cap,colours)
  trace(group,cap,.61,BEAN)
