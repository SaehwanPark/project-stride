"""04K. The roots collect behind the apex and sweep down behind each ear."""
from math import sin,cos,pi
from mathutils import Vector
from draft import Profile,fade,mix,grid,ink,item,ticks
from dyes import silk

# front and side sections of the pulled-up portion
SHELL=Profile(
  (62,.2,-6,-5.66,-6.2),(63,8.45,-5,7,-13.3),(66,16.84,-2,21.23,-20.8),
  (70,22.25,1,29.5,-25.32),(76,28.25,3.57,38.6,-29.73),
  (85,33.35,4.56,46,-33.5),(96,36.19,5.27,51.4,-34.7),
  (105,36.54,6.8,53.3,-33.62),(113,35.49,7.14,52.81,-31.43),
  (119,34.79,8.3,51.45,-30.29),(126,33.43,9.76,50.09,-28.35),
  (133,32.54,12.97,49.7,-23.74),(140,30.51,13.21,49.2,-17.85),
  (147,23.52,10.45,47.35,-14.39),(153,15.92,6,44.16,-12.7),
  (164,11.77,4.87,41.75,-13.81))
HEM=Profile((0,99.3),(.63,101.82),(1.14,110.6),(1.44,114.8),
            (1.69,116.5),(1.97,130.3),(2.36,142.57),(2.74,147.5),(pi,150.88))


def swept(angle,t):
  end,=HEM(abs(angle))
  h=mix(62,end,t**1.6)
  rx,axis,fore,aft=SHELL(h)
  a=angle+.605*sin(angle)*(1-t**1.33)
  c=cos(a)
  return (rx*sin(a),h,mix(axis,fore if c>0 else aft,abs(c)))


def axis(angle,t):
  def at(a,q):
    return Vector(swept(a,q))
  a=at(angle+.003,t)-at(angle-.003,t)
  b=at(angle,t+.001)-at(angle,t-.001)
  return a.cross(b).normalized()


def build():
  group=item('K Gather')
  angles=[pi*(2*a-1) for a in ticks(120,True)]
  rows=[[swept(a,t) for a in angles] for t in ticks(38)]
  bottom=[]
  for x,h,d in rows[-1]:
    bottom.append((x*.811,h-2.71,d*.86+1.76))
  rows.append(bottom)
  ob=grid(group,'Comb',rows,silk('#A285B5','#614774'),join=True,reverse=True)
  ink(group,ob,.437,'#422944')
