"""J7. The outer sleeve over the shoulder sits higher on the arm than the gusset."""
from math import pi,tau,cos,sin
from grid08 import group,gate,lining,steps,mix,spot,fabric,BOTH,Rail
from tint08 import cell,tints,rgb

ARCH=Rail((187.3,79.43,.0,1.,1.18),(188.86,80.29,.0,11.49,9.28),
          (193.66,83.99,-.69,16.46,18.11),(205.,86.64,-1.,22.67,28.34),
          (219.,87.3,-2.45,27.26,34.71),(235.,87.19,-2.56,30.59,36.24),
          (248.,88.82,-2.2,29.51,35.78),(259.,91.46,-1.7,27.93,32.8),
          (276.,94.82,-1.57,29.9,31.72),(286.,97.08,-1.43,30.97,31.36))


def cloth(a,t,ease=.0):
  c,d,w,h=ARCH(t)
  s=sin(a)
  f=cos(a)
  tilt=gate(t,247.,286.)
  armpit=gate(s,.38,-.67)
  rise=spot(t-252.-9.32*s,3.4)*armpit
  tug=spot(t-259.-13.8*s,3.2)*armpit
  lift=.88*rise-1.52*tug+.923*spot(t-268.+13.6*s,6.)*armpit
  y=t+tilt*(-8.92*s+2.18*f)
  return c+(w+lift+ease)*s,y,d+f*(h+ease+lift)


def swatch(a,t):
  pale,hot,dark,plum=PALETTE
  s=sin(a)
  p=gate(s,.37,-.73)
  fold=spot(t-257.-11.13*s,3.52)*p
  pull=spot(t-247.+33.4*(s+.42),4.4)*p
  light=spot(t-203.,18.)*spot(s-.52,.65)
  raw=mix(hot,pale,.456*light)
  dye=mix(raw,dark,min(.978,.19*p+.621*fold+.458*pull))
  return dye,mix(plum,dye,.145)


PALETTE=tuple(map(rgb,['#FF709F','#F72979','#AA1750','#991340']))


def draw():
  for k,j in BOTH:
    c=group('J7'+k,'Raglan '+k)
    rows=[]
    day=[]
    shade=[]
    for v in steps(56):
      row=[]
      t=mix(187.3,286.,v**1.19)
      for u in steps(68,False):
        a=tau*u
        x,y,d=cloth(a,t)
        row.append((x*j,y,d))
        sun,shadow=swatch(a,t)
        day.append(sun)
        shade.append(shadow)
      rows.append(row)
    cap=fabric(c,'Raglan '+k,rows,cell('#F42877','#A0184A','wash'),
               loop=True,inside=j<0,side08=k)
    tints(cap,day,shade)
    lining(c,cap,.955)


def gusset():
  c=group('J8','Ventilation')
  for k,j in BOTH:
    insert=[]
    for v in steps(45):
      row=[]
      t=mix(217.,286.,v)
      fan=.218+.829*gate(v,.07,.786)
      for u in steps(38):
        a=1.5*pi+(u-.5)*2.36*fan
        x,y,d=cloth(a,t,.641)
        row.append((x*j,y,d))
      insert.append(row)
    fabric(c,'Gusset '+k,insert,cell('#521E31','#2A1020'),inside=j<0,side08=k)


def bound():
  c=group('J9','Sleeve seams')
  for k,j in BOTH:
    for index,(lo,hi) in enumerate([(276.6,277.28),(278.18,278.6)]):
      rows=[]
      for t in [lo,hi]:
        row=[]
        for v in steps(68,False):
          x,y,d=cloth(tau*v,t,.885)
          row.append((x*j,y,d))
        rows.append(row)
      fabric(c,'Running stitch '+k+str(index),rows,cell('#B3154B','#68142F'),
             loop=True,inside=j<0,side08=k)
    edge=[]
    for f in steps(10):
      row=[]
      for u in steps(68,False):
        a=tau*u
        x,y,d=cloth(a,286.,.32-5.32*f)
        row.append((j*x,y+.75*sin(pi*f)-.93*f,d))
      edge.append(row)
    fabric(c,'Binding '+k,edge,cell('#99103F','#340D1A'),loop=True,inside=j<0,side08=k)
    reverse=[]
    for f in steps(4):
      row=[]
      for u in steps(68,False):
        x,y,d=cloth(tau*u,mix(286.,269.,f),-5.)
        row.append((j*x,y-1.,d))
      reverse.append(row)
    fabric(c,'Inner sleeve '+k,reverse,cell('#9B1141','#350D19'),loop=True,inside=j<0,side08=k)
