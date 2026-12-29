"""Small drawn nose accents. The line, aperture and chin share one opening."""
from dataclasses import dataclass
from math import cos,exp,pi,sin
from draft import PAIR,bezier,bound,fade,grid,item,line,mix,ticks
from dyes import silk
from planes import face,jawShift


def nose():
  group=item('H Nose')
  q=ticks(26)
  for side,j in PAIR.items():
    shape=[(.71,144.71),(1.42,143.66),(2.97,142.99),(3.41,143.11)]
    path=[]
    for t in q:
      x,h=bezier(shape,t)
      path.append((j*x,h,face(x,h)+.285))
    line(group,'Nostril.'+side,path,.206,silk('#AD6466'),
         widths=[.03+sin(pi*k)**.71 for k in q])
  steps=ticks(33)
  glint=[(.38,133.86),(.69,137.34),(.7,139.16),(.52,140.42)]
  pts=[]
  for t in steps:
    x,h=bezier(glint,t)
    pts.append((x,h,face(x,h)+.291))
  line(group,'Bridge',pts,.22,silk('#FFF6E9'),widths=[.043+sin(pi*k) for k in steps])


@dataclass(frozen=True)
class Mouth:
  half: float=7.56
  gap: float=.035
  curve: float=-.28
  tilt: float=.04
  jaw: float=0
  teeth: float=0
  roundness: float=1.


def rim(u,v):
  # Upper lip and opening are independent of the movement of the jaw.
  x=u*v.half
  k=abs(u)
  spread=max(.0001,1-k**(2.46/v.roundness))**(.68*v.roundness)
  bow=.234*exp(-(k/.187)**2)-.199*exp(-((k-.32)/.293)**2)
  a=153.44-v.curve*k**1.72+bow*(1-v.jaw)+v.tilt*u
  a-=(.36+.13*v.jaw)*v.gap*spread
  if v.curve>0:
    # Keep a nearly level shadow under the teeth on an open smile.
    target=153.33-v.curve-.17-.34*k*k+v.tilt*u
    a=mix(a,target,fade(1.3,5.6,v.gap)*fade(0,2.4,v.curve))
  return x,a,a+v.gap*spread


def speaking(x,h,v,z):
  return jawShift(x,h,face(x,h)+z,v.jaw)


def trace(coll,name,v,bounds,depth,colour,steps=5):
  rows=[]
  for t in ticks(steps):
    row=[]
    for u in ticks(54):
      k=u*2-1
      x,top,bottom=rim(k,v)
      a,b=bounds(k,top,bottom)
      row.append(speaking(x,mix(a,b,t),v,depth))
    rows.append(row)
  return grid(coll,name,rows,silk(colour),reverse=True)


def pen(v):
  g=item('I Mouth line')
  def top(k,a,b):
    w=(1-k*k)**.44
    return a-.451*w-.019,a+.114*w
  trace(g,'Fine vermilion',v,top,.39,'#763046')
  def under(k,a,b):
    w=(1-k*k)**.47
    return b-.037*w,b+.318*w+.014
  trace(g,'Lower rim',v,under,.44,'#A6495A')
  def glint(k,a,b):
    w=(1-k*k)**.36
    return b+.279*w,b+.83*w+.03
  trace(g,'Pink',v,glint,.32,'#F6B9B3')
  q=ticks(29)
  gap=[]
  for t in q:
    x,a,b=rim((t-.5)*.837,v)
    y=b+2.76-.58*(t*2-1)**2
    gap.append(speaking(x,y,v,.25))
  line(g,'Under lip',gap,.156,silk('#DC887D'),widths=[.016+sin(pi*t) for t in q])


def inside(v):
  coll=item('J Voice')
  trace(coll,'Cavity',v,lambda k,a,b:(a,b),.291,'#502036',8)
  def teeth(k,a,b):
    f=min(1,v.teeth)*max(.0,1-(abs(k)/.974)**6)
    return a,a+(b-a)*f
  trace(coll,'White arc',v,teeth,.34,'#FFF4EE')
  def warmth(k,a,b):
    f=fade(.04,2.3,v.gap)*fade(1,.24,abs(k))
    return b-.401*f*(b-a),b
  trace(coll,'Breath',v,warmth,.369,'#ED878E',7)
