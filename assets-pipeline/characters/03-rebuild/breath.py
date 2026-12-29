"""Thin resting mouth, brief inhalation and separate teeth and lower arc."""
from dataclasses import dataclass
from math import pi,cos,sin
from drafting import along,drawing,ease,mix,part,surface,world
from contour import skin


@dataclass
class Air:
  radius: float=8.1
  high: float=0.
  low: float=0.
  curve: float=0.
  teeth: float=0.
  chin: float=0.
  tilt: float=0.


def lift(p,a):
  x,y,d=p
  amount=a.chin*ease(112,132,y)*ease(0,31,d)
  return (x,y+amount,d-amount*.23)


def jaw(a):
  from bpy import data
  for name in ['Oval','Oval.line']:
    for vertex in data.objects[name].data.vertices:
      vertex.co=world(lift(drawing(vertex.co),a))


def arc(u,a):
  t=2*u-1
  room=sin(pi*(.0006+.9988*u))**.66
  line=117.7+.18*cos(pi*t)+a.curve*(1-t*t)+a.tilt*t
  top=line-room*a.high
  base=line+room*(a.low+.01)
  return a.radius*t,top,base,room


def draw(g,name,color,a,position,depth,n=5):
  rows=[]
  for v in along(n):
    row=[]
    for u in along(48):
      x,top,base,room=arc(u,a)
      y=position(u,v,top,base,room)
      d=skin(x,y)+depth
      row.append(lift((x,y,d),a))
    rows.append(row)
  return surface(g,name,rows,color)


def outline_mouth(a=Air()):
  g=part('03I Breath')
  def dark(u,v,top,base,r):
    gap=1-.54*ease(.118,0,abs(u-.5))*ease(2,0,a.low+a.high)
    return top+(v-.54)*(.61+.14*r)*gap
  draw(g,'Line','#733A36',a,dark,.55,2)
  def bottom(u,v,top,base,r):
    return base+(v-.46)*(.64-.34*ease(0,.6,min(u,1-u)))
  draw(g,'LowerArc','#A55845',a,bottom,.49,2)


def inside(a=Air()):
  g=part('03J Smile')
  draw(g,'Palette','#813540',a,lambda u,v,t,b,r: mix(t,b,v),.46,17)
  def tongue(u,v,t,b,r):
    return mix(t,b,mix(1-.59*r,.963,v))
  def upper(u,v,t,b,r):
    return mix(t,b,v*a.teeth*(.46+.48*r))
  draw(g,'Tongue','#F58D81',a,tongue,.54,9)
  draw(g,'Teeth','#FFF4E2',a,upper,.62,6)
