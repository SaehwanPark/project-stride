"""03. Seams follow the four panels of the runner's own jersey."""
from math import cos,pi,sin,sqrt
from mathutils import Vector
from drafting import Curve,SIDE,along,drawing,ease,mix,outline,part,pigment,surface
from body import hem_y,knit,top_y

BLUE='#2948A5'
ICE='#5BD7EB'
OCEAN='#158BB9'
GULL='#FBF9FF'
CLOUD='#C0CCE3'


def edge(g,name,guide,radius,color,closed=True,**tags):
  """Sweep a binding using parallel transport around the cloth edge."""
  points=[Vector(p) for p in guide]
  strip=[]
  n=len(points)
  for k,mid in enumerate(points):
    before=points[k-1] if k or closed else mid
    after=points[(k+1)%n] if k+1<n or closed else mid
    tangent=(after-before).normalized()
    if k:
      across=previous.rotation_difference(tangent)@across
    else:
      across=tangent.orthogonal().normalized()
    previous=tangent
    up=across.cross(tangent).normalized()
    r=radius(k/n) if callable(radius) else radius
    strip.append([tuple(mid+r*(across*cos(q*pi/6)+up*sin(q*pi/6))) for q in range(12)])
  if closed:
    delta=min(range(12),key=lambda t:(Vector(strip[-1][0])-Vector(strip[0][t])).length)
    strip.append(strip[0][delta:]+strip[0][:delta])
  return surface(g,name,strip,color,True,not closed,flip=True,**tags)


SIDE_LINE=Curve([(159.6,29.8),(166.5,45.76),(173,48.46),(189,48.38),
                 (200,50.94),(217,56.52),(237,60.41),(251,61.74)])


def angle_at(x,y,rear):
  lo,hi=0,pi/2
  for _ in range(13):
    guess=(lo+hi)/2
    if knit(y,pi-guess if rear else guess)[0]<x:
      lo=guess
    else:
      hi=guess
  return pi-hi if rear else hi


def opening(y,rear):
  s=(y-159.6)/(2.12 if rear else 20.6)
  if s<1e-7:
    return pi/2
  if s>=1-1e-7:
    return pi if rear else 0
  return angle_at(30.1*sqrt(1-s*s),y,rear)


def bound(y,rear):
  if y<=166.5 or y>=251:
    return pi/2
  return angle_at(SIDE_LINE(y)[0],y,rear)


def shell():
  g=part('03W00 Race yoke')
  for rear in (False,True):
    stop=161.72 if rear else 180.2
    for side,j in SIDE.items():
      tag=('Rear' if rear else 'Front')+side
      rows=[]
      for i in range(53):
        if i<19:
          y=mix(159.607,stop,sin(i/19*pi*.5))
        else:
          y=mix(stop,251,(i-19)/33)
        a=opening(y,rear)
        b=bound(y,rear)
        rows.append([knit(y,j*mix(a,b,u)) for u in along(36)])
      for i in range(1,46):
        row=[]
        for t in along(36):
          q=j*pi*.5*(2-t if rear else t)
          row.append(knit(mix(251,hem_y(q),i/45),q))
        rows.append(row)
      ob=surface(g,'Singlet.'+tag,rows,pigment(BLUE,'#182F71'),
                 flip=(j<0)!=rear,zone='tank')
      outline(g,ob,.52)


def band():
  group=part('03W01 Binding')
  around=[]
  for tail,j,order in [(False,1,False),(True,1,True),(True,-1,False),(False,-1,True)]:
    for k in range(47):
      q=(47-k if order else k)/47
      y=top_y(.5*pi*(2-q if tail else q))
      a=opening(y,tail)
      around.append(knit(y,j*a,.34))
  neck=edge(group,'Teal collar',around,2.71,pigment(ICE,OCEAN),zone='tank')
  outline(group,neck,.36,'#133965')
  for side,j in SIDE.items():
    front,rear=[],[]
    for i in range(57):
      y=mix(166.5,251,i/56)
      front.append(knit(y,j*bound(y,False),.24))
      rear.append(knit(y,j*bound(y,True),.24))
    tube=edge(group,'Teal armhole.'+side,front+rear[-2:0:-1],1.94,
              pigment(ICE,OCEAN),zone='tank')
    outline(group,tube,.36,'#123453')
  for i in [0,6.64]:
    ends=[knit(hem_y(t)-i,t,.56) for t in (k*pi/90 for k in range(180))]
    edge(group,'Topstitch.'+str(i),ends,.54 if i==0 else .31,'#132755',zone='tank')
