"""05AQ. Four shoulder panels close over the shoulder ridge and meet below the pit.
Row is a drafting mark. Height can change at the hem and across the upper back.
"""
from math import sin,cos,pi,asin,exp,sqrt
from marks import Rail,ease,piece,cloth,blend,even,keyline
from power import GIRDLE,detail
from fit_block import BODY
from lacquer import paint,tone,stroke

GOLD='#FFC228'
AMBER='#D48609'
BLACK='#2F282C'
BLACK_LOW='#171419'
BLUE='#255BCB'
IVORY='#FFF3DB'
EDGE='#291819'

START=192.87
CLOSE=277.0
END=448.42
PIT=Rail([(197.88,48.59),(201,49.68),(217,51.64),(231,56.11),(247,61.82),
          (264,68.17),(272,72.16),(277,76.12)])


def widths(y):
  w0,d0,f0,b0,p0=GIRDLE(y)
  w1,d1,f1,b1,p1=BODY(y)
  j=ease(y,232,275)
  h=ease(y,400,443)
  w=blend(j,w0+1.75,w1+1.07)+1.37*h
  d=blend(j,d0,d1)
  f=blend(ease(y,216,267),f0+1.87,f1+1.48)+3.1*h
  b=blend(ease(y,219,250),b0-1.83,b1-2.08)-8.73*h
  return w,d,f,b,blend(j,p0,p1)


def ring(y,front):
  w=widths(y)[0]
  throat=230.38 if front==1 else 201.69
  h=max(0,(y-START)/(throat-START))
  neck=32.89*sqrt(max(0,1-h*h))
  limit=pi/2 if y>=CLOSE or y<=197.88 else asin(min(1,PIT(y)[0]/w))
  return min(limit,asin(min(1,neck/w))),limit


def folds(x,y,q):
  a=abs(x)
  crease=0
  for v,lean,spread,depth,origin in [
    (351,.112,3.12,1.56,39),(365,-.212,3.54,1.51,54),
    (358,-.162,3.73,1.32,-36),(382,-.29,3.31,1.22,-44),
    (373,.323,3.6,1.74,35),(403,-.271,3.48,1.43,16),
    (422,.217,3.88,1.69,-33),(438,-.306,2.86,1.08,28)]:
    h=v+(x-origin)*lean-.0027*(x-origin)**2
    gap=y-h-7.86*(1-q)*.5
    crease+=depth*exp(-((x-origin)/39)**2)*(.61*exp(-((gap-5)/spread)**2)-exp(-(gap/spread)**2))
  side=sin((y-360)*.286+.89)*exp(-((y-361)/11.76)**2)
  return crease+1.03*side*ease(a,37,57)


def shirt(a,y,extra=0):
  u=sin(a)
  q=cos(a)
  w,d,f,b,p=widths(y)
  x=w*u
  z=d+abs(q)**p*((f if q>=0 else b)-d)
  neck=detail(x,y,q)*ease(y,270,227)
  front=ease(q,0,.44)
  z+=neck+1.68*front*exp(-((y-274)/21.47)**2-((abs(x)-28)/17)**2)
  z+=ease(q,0,-.31)*1.83*exp(-(x/9.47)**2-((y-262)/59)**2)
  r=extra+(folds(x,y,q) if y>299 else 0)
  hem=(11.64*u*u+6.33*ease(q,.07,-.98))*ease(y,405,END)
  return (x+r*u,y-hem,z+r*q)


def section(y,k,j,t,lead=0):
  a,b=ring(y,k)
  angle=blend(t,a,b)
  return shirt(j*angle if k==1 else pi-j*angle,y,lead)


def base():
  c=piece('AQ Sunflower')
  for k,f in [(1,'Front'),(-1,'Back')]:
    rows=[START+(CLOSE-START)*t for t in even(60)]
    floor=230.38 if k==1 else 201.69
    rows+= [floor-.01,floor-.098,floor-.31,197.88,197.89,198.16]
    rows+=[CLOSE+(END-CLOSE)*t for t in even(91)[1:]]
    for j,label in [(1,'L'),(-1,'R')]:
      pts=[[section(y,k,j,t) for t in even(54)] for y in sorted(rows)]
      o=cloth(c,'Tank'+f+label,pts,paint(GOLD,AMBER),inward=j*k>0,jersey=1)


def bridge(j,t,u):
  back=section(START,-1,j,t)
  front=section(START,1,j,t)
  x=front[0]
  return x,START-.93*sin(u*pi)*(1-t),blend(u,back[2],front[2])


def neck_edge():
  from marks import cord
  c=piece('AR Trim')
  for j,side in [(1,'L'),(-1,'R')]:
    rows=[[bridge(j,t,u) for t in even(11)] for u in even(18)]
    cloth(c,'Yoke'+side,rows,paint(GOLD,AMBER),inward=j>0,jersey=1)
    back=[section(blend(1-cos(t*pi*.5),201.69,START),-1,j,0,.23) for t in even(34)]
    over=[bridge(j,0,t) for t in even(18)[1:-1]]
    front=[section(blend(sin(t*pi*.5),START,230.38),1,j,0,.23) for t in even(66)]
    neck=cord(c,'Pipe'+side,back+over+front,2.11,paint(BLACK,BLACK_LOW),n=13,jersey=1)
    keyline(c,neck,.377,EDGE)


def armhole():
  from marks import cord
  c=piece('AS Binding')
  for j,side in [(1,'L'),(-1,'R')]:
    knots=[]
    for k in (1,-1):
      pts=[section(blend(t,197.88,CLOSE),k,j,1,.35) for t in even(95)]
      knots.extend(pts[::-1] if k==1 else pts[1:])
    binding=cord(c,'Binding'+side,knots,2.07,paint(BLACK,BLACK_LOW),n=12,jersey=1)
    keyline(c,binding,.347,EDGE)
