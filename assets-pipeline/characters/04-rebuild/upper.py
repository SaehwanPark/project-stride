"""04X04. Upper and mesh tongue, cut open around the ankle."""
from math import sin,cos,pi,sqrt,copysign
from draft import grid,ink,item,line,ticks,fade,mix,Profile
from dyes import silk
from last import LAST,path
ICE='#FEF9FF'
LOW='#C8ADC6'

# Height of the textile around the top of the ankle and foot.
OPENING=Profile((-43,0),(-39,.426),(-33,.65),(-23,.791),
                (-10,.799),(2,.745),(8,.457),(12,0))
RIDGE=Profile(
 (-54.5,.52),(-49,.77),(-41,.896),(-31,.96),
 (-24,.992),(-9,1),(8,.962),(22,.945),(44,.947),(63,.952),
 (73,.924),(84,.846),(89.16,.544))


def cap(j,d,u,drift=0):
  *_,down,lip,top=LAST(d)
  rise=(1-abs(u)**2.048)**.544
  width=RIDGE(d)[0]
  x,h,z=path(j,d,u*(.966+.036*rise),lip+2.1)
  axis=LAST(d)[0]
  narrow=mix(.979,width,rise**1.44)
  x=j*(axis+(j*x-axis)*narrow+drift*u)
  h+=(-lip-2.1+top)*rise-drift*(.17+.83*rise)
  return x,h,z


def draw(k,j):
  g=item('X04'+k+' Upper')
  depths=[-54.5+11.5*t for t in ticks(11)[:-1]]+[-43+55*t for t in ticks(42)[:-1]]
  depths+=[12+77.16*t for t in ticks(54)]
  for side in [-1,1]:
    rows=[]
    for d in depths:
      limit=OPENING(d)[0]
      row=[cap(j,d,side*mix(limit,1,sin(pi*t*.5))) for t in ticks(26)]
      rows.append(row)
    ob=grid(g,'Upper'+k+str(side),rows,silk(ICE,LOW),reverse=j*side>0)
    ink(g,ob,.447,'#67455F')
    points=[cap(j,mix(-43,12,t),side*OPENING(mix(-43,12,t))[0],.347) for t in ticks(62)]
    bound=line(g,'Binding'+k+str(side),points,2.28,silk('#F8EEFB','#AC94B8'),count=11)
    ink(g,bound,.389,'#643E63')
