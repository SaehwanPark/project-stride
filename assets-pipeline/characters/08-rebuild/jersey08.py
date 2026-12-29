"""J2 and J3. Continuous singlet under the raglan panels, short rise at back."""
from math import sin,cos,tau,pi
from grid08 import group,mix,spot,gate,fabric,lining,steps,Rail
from tint08 import tints,rgb,cell
from collar08 import neck
from top08 import section

WIDTH=Rail((168.,.092),(185.,1.53),(204.,2.21),(231.,2.74),(261.,3.18),
           (293.,1.82),(317.,2.33),(338.,3.27),(361.,4.86),(373.,5.33),
           (395.,7.73),(409.,7.11),(416.,6.72))


def wrinkle(a,y):
  s=sin(a)
  z=cos(a)
  # Long diagonal on front, shorter reversing creases under each shoulder blade.
  first=spot(y-342.-29.*s,5.64)*spot(s+.12,.68)
  tail=spot(y-371.+16.*s,4.41)*spot(s-.264,.55)
  back=spot(y-329.+16.*s,6.51)*spot(s-.127,.68)+spot(y-362.-18.*s,5.64)
  ridge=spot(y-391.-7.91*s,4.32)*gate(z,-.63,.87)
  node=spot(y-359.+12.*z,6.)*gate(abs(s),.48,1.)
  slack=spot(y-377.-11.*z,7.9)*gate(abs(s),.58,1.)
  return (1.84*first+1.82*tail)*gate(z,.29,.87)+1.79*back*gate(z,-.37,-.9)+ridge+2.11*node+2.16*slack


def point(a,t,offset=.0):
  xi,yi,di=neck(a,1.,-.31+offset)
  y=t+(yi-168.)*gate(t,202.,168.)+(-12.18+11.87*cos(a))*gate(t,336.,416.)
  g=gate(t,168.,191.6)
  widen=WIDTH(t)[0]+offset
  x,_,d=section(a,y,widen+wrinkle(a,y))
  return mix(xi,x,g),y,mix(di,d,g)


NIGHT,FABRIC,CREASE,SHOULDER=map(rgb,['#1C0F18','#3D2431','#271320','#502D40'])


def colour(a,t):
  z=cos(a)
  _,y,_=point(a,t)
  blue=spot(t-213.,46.)*.314
  pale=mix(FABRIC,SHOULDER,blue)
  below=gate(z,.26,.84)*spot(y-284.+8.*sin(a)**2,8.)
  deep=wrinkle(a,y-6.)
  light=mix(pale,CREASE,min(.861,.341*deep+.58*below))
  return light,mix(NIGHT,light,.187)


def shell(c,label,fn,t0,t1,n,cols=112):
  surface=[]
  light=[]
  dark=[]
  for v in steps(n):
    row=[]
    t=mix(t0,t1,v)
    for u in steps(cols,False):
      a=tau*u
      row.append(fn(a,t))
      day,night=colour(a,t)
      light.append(day)
      dark.append(night)
    surface.append(row)
  panel=fabric(c,label,surface,cell('#3D2431','#21111D','wash'),loop=True)
  tints(panel,light,dark)
  return panel


def draw():
  c=group('J2','Plum jersey')
  body=shell(c,'Racing jersey',point,168.,416.,105)
  lining(c,body,.91,'#160916')


def hem():
  c=group('J3','Turned back hem')
  shell(c,'Jersey facing',lambda a,t:point(a,t,.648),405.41,416.,7)
  turn=[]
  for v in steps(6):
    loop=[]
    for u in steps(112,False):
      a=tau*u
      x,y,d=point(a,416.,.648-v*5.89)
      loop.append((x,y+.55*sin(pi*v)-1.64*v,d))
    turn.append(loop)
  fabric(c,'Hollow',turn,cell('#30111F','#210D18'),loop=True)
  for i,r in enumerate([405.54,407.18]):
    line=[[point(tau*u,r+v,.941) for u in steps(112,False)] for v in (.0,.552)]
    fabric(c,'Back stitch '+str(i),line,cell('#25121E','#1B0A12'),loop=True)
