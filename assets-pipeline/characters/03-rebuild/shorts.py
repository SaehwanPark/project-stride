"""03. The compression layer is one surface with two open hems."""
from math import cos,pi,sin
from drafting import Curve,SIDE,along,drawing,ease,mix,model,outline,part,pigment


BAND=Curve([
  (366,50,2,48,-35),(384,62.7,1,51,-44),(400,73.9,.2,54.1,-52),
  (421,82.12,-.77,58.8,-60.9),(441,88.72,-1,61.91,-63.94),
  (454,90.65,-1.2,63.14,-62.68),(466,91.3,-.3,63.7,-60.14),
  (486,91.4,2,64,-53.42),(504,90.7,5.8,63.63,-48.17),(525,89,8,60,-43.66)
])


def hem(a):
  return 516.92-4.7*sin(a)+.92*cos(a)


def panel(y,t,j,offset=0):
  width,centre,front,back=BAND(y)
  # At the centre gusset the front and rear finish at the same point.
  # Both front centres, both back centres and the two inseams are welded.
  a=(t+pi*.5)*.5
  x0=width*sin(a)
  rise=ease(466,516,y)*3.38
  x1=(width+rise)*.5+(width-rise)*.5*sin(t)
  x=mix(x0,x1,ease(406,466,y)**2.32)
  c=cos(t)
  b=cos(a)
  divide=ease(416 if b>0 else 409,466,y)**1.6
  turn=cos(mix(a,t,divide))
  # The inner seam is deeper than the outside; round it into the thighs.
  turn+=.019*sin(2*a)*ease(0,.7,abs(b))*ease(461,428,y)*ease(401,423,y)
  if b<0:
    turn-=.028*ease(397,423,y)*ease(476,446,y)*sin(2*a)**2
  end=front-centre if b>0 else centre-back
  return j*(x+sin(t)*offset),y,centre+end*turn+c*offset


def shorts():
  group=part('03Z11 Shorts')
  points,faces,lookup=[],[],{}
  def weld(p):
    key=tuple(round(x,5) for x in p)
    if key not in lookup:
      lookup[key]=len(points)
      points.append(p)
    return lookup[key]
  for j in SIDE.values():
    def at(u,v):
      t=mix(-pi/2,3*pi/2,u)
      y=mix(366,466,v*1.5) if v<=2/3 else mix(466,hem(t),v*3-2)
      return weld(panel(y,t,j))
    grid=[[at(u,v) for u in along(76)] for v in along(45)]
    for above,below in zip(grid,grid[1:]):
      for a,b,c,d in zip(above,below,below[1:],above[1:]):
        face=[a,b,c,d]
        faces.append(face if j==1 else face[::-1])
  obj=model(group,'Compression',points,faces,pigment('#303D62','#243357'),zone='shorts')
  outline(group,obj,.63)
