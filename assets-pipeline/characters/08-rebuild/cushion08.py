"""08D1. Low foam wedge. Station d is measured along the side drawing."""
from math import tau,cos,sin,pi
from grid08 import BOTH,Rail,mix,steps,gate,spot,group,lining,fabric
from tint08 import cell,tints,rgb

# d, axis, outside radius, inside radius, seam with upper and lowest rubber
FORM=Rail(
  (-38.,94.22,.1,.1,954.4,960.5),(-36.,94.4,10.78,10.69,948.57,968.66),
  (-32.,94.71,18.43,17.37,944.8,975.12),(-26.,95.13,24.64,24.1,947.71,980.83),
  (-18.,95.71,27.7,27.86,951.4,983.94),(-9.,96.12,29.2,29.5,954.17,985.),
  (.0,96.74,29.68,29.96,955.44,985.),(14.,98.66,29.43,26.76,956.61,982.47),
  (28.,100.92,29.18,21.13,958.4,979.48),(36.,102.34,29.94,20.75,960.2,980.7),
  (44.,103.66,31.7,23.33,962.21,982.77),(59.,105.77,34.68,30.61,965.,985.),
  (74.,106.74,36.71,34.32,965.37,985.),(82.,107.31,35.91,35.04,965.27,985.),
  (92.,108.25,33.68,34.69,963.61,983.65),(104.,109.53,29.68,31.72,960.02,979.03),
  (115.,110.12,21.67,24.53,952.28,970.72),(120.,109.8,13.36,16.25,949.06,965.71),
  (123.6,108.98,.11,.11,952.12,958.85))
HEEL=-38.
TIP=123.6


def deck(u,d):
  x,outside,inside,top,base=FORM(d)
  arc=gate(d,103.,122.)
  heel=gate(d,-24.,-38.)
  wall=gate(abs(u),.63,1.)
  middle=spot(d-27.,17.)*gate(u,.11,-.86)
  rise=1.86*wall+.44*spot(u,.24)+3.38*middle
  seam=top-2.84*middle+.64*wall
  ground=base-rise*(1.-.82*max(arc,heel))
  return x+(outside if u>0. else inside)*u,seam,ground


def perimeter(n):
  for r in steps(n,False):
    a=tau*r
    d=mix(HEEL,TIP,(cos(a)+1.)*.5)
    yield (.0 if abs(sin(a))<1e-6 else 1. if r<.5 else -1.),d


def foam(k,j,c):
  line=Rail((.0,.922,-.0),(.12,.978,.43),(.29,.995,.14),(.46,.99,-.36),
            (.72,1.,.08),(.93,.981,.0),(1.,.954,.0))
  ribs=[]
  days=[]
  dim=[]
  pale,lit,dark=map(rgb,['#F8EDEE','#FFFAF8','#D5B9C4'])
  for p in steps(19):
    side=[]
    w,h=line(p)
    for u,d in perimeter(144):
      x,top,bottom=deck(u*w,d)
      t=mix(top-.56,bottom-5.69+gate(d,113.,123.)*3.4,p)+h
      side.append((j*x,t,d))
      sun=mix(pale,lit,spot(p-.32,.21))
      days.append(mix(sun,dark,.44*gate(p,.69,1.)))
      dim.append(mix(dark,sun,.114))
    ribs.append(side)
  rim=fabric(c,'Foam '+k,ribs,cell('#F8EDEE','#D5B9C4','wash'),loop=True,inside=j<0,shoe=k)
  tints(rim,days,dim)
  lining(c,rim,.675,'#581C31')


def draw():
  for k,j in BOTH:foam(k,j,group('D1'+k,'Rebound '+k))


def plane(c,j,k,up):
  sheet=[]
  for v in steps(72):
    d=mix(HEEL,TIP,.5-.5*cos(pi*v))
    row=[]
    for q in steps(28):
      u=(2.*q-1.)*(.946 if up else .968)
      x,seam,y=deck(u,d)
      t=seam-.645 if up else y-5.12+3.38*gate(d,113.,123.)
      row.append((j*x,t,d))
    sheet.append(row)
  name='Insole' if up else 'Arch'
  fabric(c,name+' '+k,sheet,cell('#FFF4F4','#E1C6CD'),aim=(.0,-1. if up else 1.,.0),shoe=k)


def caps():
  for k,j in BOTH:
    c=group('D2'+k,'Arch '+k)
    plane(c,j,k,True)
    plane(c,j,k,False)
    seam=[]
    for v in steps(5):
      ribbon=[]
      for u,d in perimeter(144):
        x,top,y=deck(u*(.913+.062*sin(pi*v)),d)
        ribbon.append((j*x,top-1.56+1.78*v,d))
      seam.append(ribbon)
    fabric(c,'Welt line '+k,seam,cell('#D3ABB7','#995A71'),loop=True,inside=j<0,shoe=k)
