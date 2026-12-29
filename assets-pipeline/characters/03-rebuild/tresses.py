"""Low left tie with a fitted crown and a split fringe."""
from math import sin,cos,pi,radians,exp
from mathutils import Vector
from drafting import Curve,along,ease,mix,part,outline,pigment,surface

NAVY='#172F50'
ROOT='#101C33'
DYE='#0E1930'
BLADE=[('#244268','#122540'),('#203B60','#10213C'),
       ('#24446A','#142844'),('#1F3B5F','#13233C')]

# Each row is the swept cap at eye level coordinates. The temple and rear
# hairline have different lengths, leaving a seam for individual side sweeps.
DOME=Curve([
 (11,4.8,5,-9,6,7),(14,16.1,4,-10,17,20),(22,29.35,2.7,-11,31,34),
 (33,38.1,.8,-10,41,45.5),(47,44.66,.15,-9,51,53.7),
 (60,46.52,0,-8,54,58.6),(74,46.5,0,-7,54,59.7),
 (86,44,0,-8,53,57.4),(99,39.6,0,-12,44,49.1),
 (108,32,2,-16,36,39),(116,20,5,-18,25,28),(122,9,7,-24,14,16),
])
HEM=Curve([(0,38),(17,40),(29,46),(41,59),(59,73.5),(73,86.5),(85,78.6),
           (90,77),(99,79.9),(113,103),(131,111),(158,117.8),(180,117.2)])


def crown(y,a,layer=0.):
  width,x,d,front,back=DOME(y)
  q=radians(a)
  return x+(width+layer)*sin(q),y,d+(layer+(front if cos(q)>0 else back))*cos(q)


def base():
  g=part('03K Crown')
  def row(t):
    pts=[]
    for a in range(-180,180,3):
      end=HEM(abs(a))[0]
      y=mix(11,end,t)
      inset=ease(.76,1,t)*(7.8-5.4*ease(31,70,abs(a))+4.5*ease(121,155,abs(a)))
      pts.append(crown(y,a,-.72-inset))
    return pts
  cap=[(5+.06*sin(radians(a)),10.5,-9+.06*cos(radians(a))) for a in range(-180,180,3)]
  ob=surface(g,'Cap',[cap]+[row(t) for t in along(48)],pigment(NAVY,ROOT),True,False)
  outline(g,ob,.43,DYE)
