"""03A. Cross sections read jointly from the forward and ear-side drawings."""
from math import cos,exp,radians,sin
from drafting import Curve,drawing,ease,outline,part,pigment,surface

# y, half breadth, depth at the widest point, brow-to-jaw line, occipital line,
# front roundness. The lower silhouette is steeper behind the ear.
HEAD=Curve([
 (16.8,.7,-11,-10.2,-12,1),
 (18,9,-11,-1,-21,1),
 (22,18.9,-11,8,-32,1),
 (31,30.1,-10,21,-47,1),
 (45,39.2,-9,34.5,-57,.91),
 (60,42.25,-7.7,40.7,-61,.84),
 (69,41.9,-7,42.6,-61,.78),
 (77,41,-5.8,43,-59.5,.73),
 (83,40.6,-5,42,-56.1,.68),
 (90,40,-4,41.6,-51.2,.69),
 (98,39,-1.6,42,-43.2,.75),
 (103,38,.25,42.1,-36,.8),
 (108,36.8,3,42.2,-28,.82),
 (112,35.3,5.9,42,-19,.86),
 (117,32.1,10.8,41.9,-9,.91),
 (122,26.5,17,40.1,.6,.97),
 (129,16,25.4,39.7,14.4,.94),
 (133,9.3,29,39.1,21.3,1),
 (135.6,4.65,31,37.4,26.7,1),
 (136.8,1.97,32.3,35,30.1,1),
 (137,.42,32.5,33.1,32,1),
])
BRIDGE=Curve([
 (76,0,6.4),(81,.7,6.1),(89,1.1,5.35),(94,3.5,4.8),(99,8.2,4.55),
 (101.4,10.9,4.25),(102.15,11.15,4.21),(103.5,10.15,4.19),
 (105.4,7.5,4.4),(107.4,3.4,4.9),(110,.3,5.1),(112,0,6.1),
])
LIP=Curve([(110,0),(114,1.25),(116,1.8),(117.8,.35),(119.85,1.1),
           (122,0),(124,-.8),(127,0)])


def form(x,y):
  ridge,w=BRIDGE(y)
  bridge=ridge*exp(-((x/w)**2))
  # Let the lip corners turn around the jaw instead of ending exactly
  # on the front tangency. The centre of the profile stays in place.
  bend=exp(-(x/5.6)**2)-exp(-(x/14.8)**2)
  mouth=LIP(y)[0]*exp(-((x/8.8)**2))+3.84*bend*exp(-((y-117)/7.8)**2)
  socket=-2.44*exp(-((y-86.4)/6.9)**2-((abs(x)-19.8)/11.2)**2)
  cheek=1.62*exp(-((y-98.6)/8.5)**2-((abs(x)-24)/10)**2)
  return bridge+mouth+socket+cheek


def skin(x,y):
  width,centre,front,_,power=HEAD(y)
  return centre+(front-centre)*max(0,1-(x/width)**2)**(.5*power)+form(x,y)


def point(t,y):
  width,centre,front,back,power=HEAD(y)
  u=sin(t)
  c=cos(t)
  x=width*u
  if c>0:
    f=centre+(front-centre)*c**power+form(x,y)
  else:
    f=centre+(centre-back)*c
  return x,y,f


def light(v):
  x,y,d=drawing(v.co)
  depth=ease(2,26,d)
  jaw=1-ease(127,138,y)
  temple=1-ease(31,41.6,abs(x))
  return (.29+.71*temple)*depth*jaw


def sculpt():
  g=part('03A Oval')
  deg=[-180+3*i for i in range(40)]
  deg+=list(range(-60,-9,2))+[x*.9 for x in range(-10,11)]
  deg+=[-q for q in reversed(deg) if -180<q<-9]
  levels=sorted(set([*HEAD.stops,*BRIDGE.stops,*LIP.stops]+
                    [i*2 for i in range(10,39)]+[i for i in range(79,137)]))
  face=surface(g,'Oval',[[point(radians(t),y) for t in deg] for y in levels],
               pigment('#FFD8BB','#E39878',face=True),True,True)
  attr=face.data.color_attributes.new(name='FaceLight',type='FLOAT_COLOR',domain='POINT')
  for v in face.data.vertices:
    a=light(v)
    attr.data[v.index].color=(a,a,a,1)
  outline(g,face,lambda v: .154+.3*ease(119,135,drawing(v.co)[1]),'#482C35')
