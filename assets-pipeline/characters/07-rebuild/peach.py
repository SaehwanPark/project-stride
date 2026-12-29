"""Round cheek flowing into a narrow chin. Side column 519 is the nose tip."""
from math import sin,cos,sqrt
from mountain import part,Stroke,net,trace,shade,ease,lerp,sweep,FULL
from midsun import paint,hues,layer,tone

DAY='#FFC293'
DUSK='#D87852'
OUT='#50251C'

# Row, half-width, top of central facial plane, side depth, occipital depth.
CUT=Stroke(
 (20.,.16,-7.,-7.1,-7.3),(22.,14.,11.7,-7.1,-25.),
 (31.,30.,29.3,-7.5,-45.5),(43.,41.8,41.7,-7.61,-55.2),
 (56.,47.4,49.1,-8.,-63.6),(68.,48.4,53.4,-8.4,-67.2),
 (78.,47.62,53.23,-8.7,-67.7),(87.,48.39,51.43,-9.,-66.8),
 (96.,46.42,50.,-8.7,-65.2),(103.,43.2,50.47,-8.1,-61.),
 (109.,41.1,51.4,-7.4,-55.8),(115.,38.7,52.2,-5.96,-50.),
 (120.,36.1,53.12,-2.51,-43.14),(124.,33.4,53.84,1.2,-36.1),
 (128.,30.6,51.8,5.6,-27.7),(132.,27.2,49.6,10.4,-17.6),
 (136.,23.2,48.46,15.81,-5.23),(141.,17.84,46.13,22.81,9.17),
 (146.,10.36,44.55,30.51,22.63),(149.,5.2,42.04,35.69,31.1),
 (150.62,1.84,39.48,37.64,36.14),(150.81,.07,38.11,38.07,38.01))
TIP=Stroke((93.,0.),(100.,.74),(105.,3.21),(108.8,7.82),
           (110.4,9.03),(112.7,8.46),(116.,5.33),(120.,1.56),(122.8,0.))


def move(v,f,jaw):
  down=jaw*ease(v,114.,140.)
  return v+down*5.29,f-down*2.83


def front(u,v,cut=None):
  r,peak,side,_=cut or CUT(v)
  flat=ease(v,42.,89.)*ease(v,152.,128.)
  x=abs(u)/r
  orbital=shade(v-86.,32.)
  power=2.+.24*flat+.37*orbital-.641*shade(v-125.,14.1)
  arch=max(0.,1.-x**power)**(1./power)
  cheek=1.24*shade(abs(u)-26.,14.)*shade(v-106.6,15.8)
  inset=5.82*ease(abs(u),1.25,13.4)*shade(abs(u)-18.,18.)*shade(v-91.6,15.3)
  nose=TIP(v)[0]*shade(u,7.64+1.48*shade(v-112.,3.6))
  dimple=2.13*shade(abs(u)-17.4,8.51)*shade(v-124.,10.9)
  return lerp(side,peak,arch)+arch*(cheek-inset+nose-dimple)


def onface(u,v,above=.41,jaw=0.):
  y,z=move(v,front(u,v),jaw)
  return u,y,z+above


def shape(jaw):
  collection=part('A','Peach')
  bands=[]
  pigment=[]
  lift=[]
  light=tone(DAY)
  shade_tone=tone(DUSK)
  blush=tone('#F78D65')
  for i in sweep(145):
    v=lerp(20.,150.81,i)
    cut=CUT(v)
    r,peak,side,back=cut
    band=[]
    for j in sweep(128,True):
      a=j*FULL
      u=r*sin(a)
      c=cos(a)
      f=front(u,v,cut) if c>=0 else side+(side-back)*c
      band.append((u,*move(v,f,jaw)))
      flush=shade(abs(u)-31.,10.8)*shade(v-107.,7.82)*ease(c,.1,.53)
      bright=shade(v-127.,19.)*ease(c,.27,.93)
      colour=lerp(light,blush,.34*flush)*(1.+.048*bright)
      pigment.append((colour.clip(0.,1.),lerp(shade_tone,colour,.36)))
      lift.append(.19+.805*ease(c,-.09,.53)*ease(v,27.,66.)*ease(v,151.,145.1))
    bands.append(band)
  face=net(collection,'Dimples',bands,paint(DAY,DUSK,'cheek'),ring=True)
  hues(face,pigment)
  layer(face,'FaceLight',lift)
  trace(collection,face,lambda p:(.81+.28*ease(p.y,98.,144.))*(1.-.59*shade(p.x,12.)*shade(p.y-111.,10.)),OUT)
