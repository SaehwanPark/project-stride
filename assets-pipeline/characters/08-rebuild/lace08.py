"""D14. Round, individually crossed red ties seated in the eyelets."""
from math import sin,cos,pi,tau
from mathutils import Vector
from grid08 import BOTH,group,steps,mix,gate,spot,fabric,lining,Rail
from tint08 import cell,tints,rgb
from eyelet08 import hole
from vamp08 import VAMP

DYE,HOT,SHADE,EDGE=map(rgb,['#F32A6C','#FFADBE','#B4164A','#FF497B'])


def cord(c,label,j,k,spine,radius=1.13):
  axis=list(map(Vector,spine))
  path=[]
  sun=[]
  shadow=[]
  guide=Vector((.0,-1.,.0))
  for i,p in enumerate(axis):
    tang=(axis[min(i+1,len(axis)-1)]-axis[max(i-1,0)]).normalized()
    if abs(guide.dot(tang))>.997:guide=Vector((.0,.0,1.))
    out=tang.cross(guide).normalized()
    guide=out.cross(tang).normalized()
    row=[]
    for u in steps(10,False):
      r=guide*cos(u*tau)+out*sin(u*tau)
      a=p+radius*r
      row.append((a.x*j,a.y,a.z))
      sun.append(mix(DYE,HOT,.882*spot(u-.074,.169)))
      shadow.append(mix(SHADE,EDGE,.794*spot(u-.074,.121)))
    path.append(row)
  panel=fabric(c,label+' '+k,path,cell('#F32A6C','#B4164A','wash'),loop=True,
               inside=j<0,shoe=k)
  tints(panel,sun,shadow)
  lining(c,panel,.287,'#94183C')


def bridge(a,b,high):
  route=[]
  for u in steps(29):
    x,t,d=(mix(l,r,u) for l,r in zip(a,b))
    loft=2.17+10.8*gate(d,44.,29.)
    peak=VAMP(d)[0]-loft-1.51-2.25*high
    t=mix(t,min(peak,t-2.),gate(sin(pi*u),.0,.64))
    route.append((x,t,d))
  return route


def draw():
  for k,j in BOTH:
    c=group('D14'+k,'Laces '+k)
    cord(c,'Start',j,k,bridge(hole(1,4),hole(-1,4),.0))
    for i in range(4):
      for name,side in [('Out',1),('In',-1)]:
        spine=bridge(hole(side,i),hole(-side,i+1),.0 if side<0 else 1.)
        cord(c,'Lace '+name+str(i),j,k,spine)


def bow():
  for k,j in BOTH:
    c=group('D15'+k,'Double bow '+k)
    center=(103.84,901.54,40.84)
    for name,side in [('Outside',1),('Inside',-1)]:
      pull=Rail((.0,*hole(side,0)),(.23,103.7+13.81*side,899.67,36.83),
                (.59,103.93+8.32*side,898.12,38.98),(1.,*center))
      cord(c,'Fasten '+name,j,k,pull.sample(18))
      forward=3.81 if side>0 else .0
      sx=lambda s:103.67+s*side
      loop=Rail((.0,*center),(.28,sx(19.),904.19,38.7+forward),
                (.51,sx(29.27),915.46,43.1+forward),(.62,sx(27.3),919.18,45.14+forward),
                (.813,sx(17.7),909.24,45.7+forward),(1.,*center))
      cord(c,'Bow '+name,j,k,loop.sample(41),1.263)
      tail=Rail((.0,*center),(.342,sx(11.77),901.7,42.71),
                (.715,sx(21.72),911.34,40.04-forward),(1.,sx(26.71),924.38,37.86-forward))
      cord(c,'End '+name,j,k,tail.sample(25),1.04)
    tie=[]
    for s in steps(41):
      a=4.52*pi*s
      tie.append((101.72+4.46*s,901.53+2.416*sin(a),40.74+2.71*cos(a)))
    cord(c,'Knot',j,k,tie,1.576)
