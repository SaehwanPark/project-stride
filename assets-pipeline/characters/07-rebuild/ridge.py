"""Neck to shoulder, then a close fitting training shell for the proportions board."""
from math import cos,sin
from mountain import FULL,part,Stroke,sweep,net,trace,lerp,shade,ease
from midsun import paint,tone,hues

DAY='#FFC192'
SUN='#DE8056'
LINE='#573121'
KNIT='#4C685B'
NIGHT='#2F3F39'

# Neck rings widen into the trapezius. Front sits lower than the nape.
NECK=Stroke((0.,21.,111.,13.,-9.,-33.,0.),(.22,24.,133.,18.,-10.,-34.,1.),
            (.5,22.9,156.,11.,-10.,-32.,3.),(.7,25.,167.,17.,-9.,-36.,9.),
            (.85,31.,174.,24.,-9.,-39.,13.),(1.,37.,178.,31.,-8.,-44.,15.))


def opening(t,a,grow=0.):
  w,h,front,side,back,drop=NECK(t)
  edge=cos(a)
  y=h+drop*edge+.9*sin(a)**2
  z=side+(front-side if edge>0. else side-back)*edge
  if edge>0.:
    z+=.92*shade(abs(sin(a))-.389,.149)*shade(t-.75,.25)
  return (w+grow)*sin(a),y,z+grow*edge


def neck():
  c=part('T','Pass')
  rows=[]
  colours=[]
  base,low=tone(DAY),tone(SUN)
  for i in sweep(31):
    row=[]
    for x in sweep(72,True):
      a=x*FULL
      edge=cos(a)
      u,y,z=opening(i,a)
      row.append((u,y,z))
      chin=157.+6.9*max(edge,0.)**6-23.*(1.-edge**2)
      below=ease(y,chin-6.,chin+1.)
      collar=shade((y-185.+.14*abs(u)),1.4)*ease(abs(u),3.,10.)*max(edge,0.)
      pigment=lerp(low,base,.36+.639*below-.55*collar)
      colours.append((pigment,lerp(low,pigment,.22)))
    rows.append(row)
  collar=net(c,'Neck',rows,paint(DAY,SUN,'wash'),ring=True)
  hues(collar,colours)
  trace(c,collar,.92,LINE)


# Volume underneath the jersey. The round neck and shoulder are one surface.
BASE=Stroke((0.,37.,178.,31.,-8.,-44.,15.),
            (.084,67.,188.,34.,-7.,-47.,10.9),
            (.171,84.,205.,42.,-6.,-52.,8.),
            (.246,81.,222.,58.,-5.,-53.,5.),
            (.356,76.,248.,77.,-1.,-51.,.21),
            (.416,72.,262.,79.,2.,-48.,.1),
            (.50,65.,284.,70.,6.,-41.,1.23),
            (.58,60.,303.,65.,9.,-36.,.98),
            (.684,56.,328.,61.,13.,-32.,0.),
            (.766,57.,344.,60.,14.,-31.,0.),
            (.91,66.,376.,62.,13.,-36.,.43),
            (1.,71.,394.,66.,9.,-43.,2.3))


def form(t,a):
  if t<=.0:return opening(1.,a)
  w,h,front,side,back,drop=BASE(t)
  edge=cos(a)
  y=h+drop*edge+.9*sin(a)**2*ease(t,.1,.0)
  nape=back+.95*shade(sin(a),.124)
  z=side+(front-side if edge>0. else side-nape)*edge
  z+=4.36*shade(t-.389,.081)*shade(abs(sin(a))-.44,.29)*ease(edge,.1,.67)
  return w*sin(a),y,z


def drill():
  c=part('U','Training')
  rows=[[form(t,FULL*x) for x in sweep(64,True)] for t in sweep(47)]
  top=net(c,'Training',rows,paint(KNIT,NIGHT),ring=True)
  trace(c,top,.89,'#2A2922')
