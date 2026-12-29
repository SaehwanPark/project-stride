"""Cream jersey. Shoulders and hem lie on Yuzu's own S151 pattern."""
from math import sin,cos,pi
from mountain import Stroke,LR,FULL,net,trace,part,shade,ease,sweep,lerp
from ridge import form
from midsun import paint

VANILLA='#FFE8C5'
SHADE='#D19B72'
HEMMED='#8C4721'
CORD='#572D1B'
TANGELO='#FF7516'
FOLD='#CA460E'
BROWN='#6A3722'
DARK='#432018'


def cream():return paint(VANILLA,SHADE)
def orange():return paint(TANGELO,FOLD)


def cloth(t,a,d=0.):
  u,y,f=form(t,a)
  h,l=cos(a),sin(a)
  # Three folds break differently on either side of the tucked hem.
  side=abs(l)
  loose=ease(t,.02,.184)*(.65+.35*ease(t,.42,.64))
  ease_out=loose*(5.2+2.1*ease(t,.493,.733))
  ripple=(2.44*shade(t-.852+.062*l,.028)-2.7*shade(t-.881+.076*l,.016)
          +3.38*shade(t-.92+.024*l,.039)+1.9*shade(t-.672-.089*l,.038))
  ripple*=.41+.63*side
  roll=1.1*shade(t-.652+.171*l*h,.013)*side
  d+=ease_out+ripple-roll
  return u+l*d,y,f+h*d


def shell(dyed=False):
  c=part('AA','Vanilla')
  if dyed:
    import printwork
    top=printwork.peaks(c)
  else:
    rows=[[cloth(.957*t,FULL*r) for r in sweep(96,True)] for t in sweep(69)]
    top=net(c,'Vanilla',rows,cream(),ring=True,shirt=True)
  trace(c,top,1.,CORD)


def piping():
  c=part('AB','Crew')
  rows=[]
  for t,d,dy in [(.0,-1.5,-1.45),(.0,.23,-2.),(.0,1.14,-1.43),
                 (.008,1.56,-.28),(.019,1.75,1.02),(.024,1.36,2.03),
                 (.026,1.29,2.26),(.027,-.01,2.41)]:
    row=[]
    for s in sweep(90,True):
      a=FULL*s
      u,y,f=cloth(t,a,d)
      row.append((u,y+dy,f))
    rows.append(row)
  band=net(c,'Collar',rows,orange(),ring=True,shirt=True)
  trace(c,band,.57,HEMMED)


SLEEVE=Stroke((0.,65.,184.,-5.,3.,5.5),(.13,74.,190.,-6.,11.,15.4),
              (.301,79.,201.,-8.,21.2,26.),(.461,84.,216.,-9.,24.8,31.4),
              (.676,89.,239.,-11.,26.,34.),(.853,93.,262.,-12.,26.2,34.),
              (1.,95.,279.,-13.,28.,34.3))


def cover(j,t,a,d=0.):
  x,y,z,w,l=SLEEVE(t)
  h,s=cos(a),sin(a)
  crease=1.6*shade(t-.73-.21*h,.032)*ease(s,.04,-.73)
  size=d-crease
  y-=s*(7.56*ease(t,.44,.96))
  return j*(x+s*(w+size)),y,z+h*(l+size)


def sleeves():
  c=part('AC','Raglan')
  for k,j in LR:
    rows=[]
    for t in sweep(28):
      rows.append([cover(j,t*.922,FULL*s) for s in sweep(48,True)])
    piece=net(c,'Sleeve '+k,rows,cream(),ring=True,reverse=j<0,sleeve=k)
    trace(c,piece,.95,CORD)
    rows=[]
    for t,d in [(.908,-.8),(.91,.55),(.921,1.03),(.976,1.02),(1.,.94),(1.,-1.02),(.981,-1.62)]:
      rows.append([cover(j,t,FULL*s,d) for s in sweep(48,True)])
    cuff=net(c,'Arm hem '+k,rows,cream(),ring=True,reverse=j<0,sleeve=k)
    trace(c,cuff,.694,HEMMED)


YOKE=Stroke((0.,36.,177.,-7.),(.069,57.,181.,-3.),
             (.119,68.,183.6,-3.),(.178,78.,186.7,-5.),
             (.229,89.,190.,-2.6),(.309,99.9,199.,-2.4),(.46,108.,214.,-1.2))


def shoulder(j,t,d):
  b=1.446+d*(.327+.044*ease(t,.48,.23))
  dist=1.35+.69*ease(t,.871,.912)
  target=cover(j,t,b,dist)
  if t>=.46:return target
  u,y,f=YOKE(t)
  w=ease(t,.186,.46)
  x,h,z=target
  dip=1.9*d*d-2.8*d-.13
  front=1.-w
  return (j*u*front+x*w,
          (y+dip)*front+(h-1.2*front)*w,
          (f-d*10.2)*front+z*w)


def panels():
  c=part('AD','Summit')
  for k,j in LR:
    rows=[[shoulder(j,t,2.*s-1.) for s in sweep(14)]
          for t in [i*.01 for i in range(27)]+[.26+.74*i/36 for i in range(1,37)]]
    net(c,'Trail tape '+k,rows,orange(),reverse=j<0,sleeve=k)
    for tag,m in [('Sun',1),('Pine',-1)]:
      rows=[]
      for t in sweep(22):
        a=.811+.445*t*t+.043*t
        phase=.024+.33*t
        row=[]
        for d in (-.019,.0,.019):
          da=a+d
          u,y,f=cloth(phase,j*(da if m==1 else pi-da),.71)
          row.append((u,y-.31,f))
        rows.append(row)
      net(c,'Seam '+tag+k,rows,paint('#ED822C','#B95220'),normal=(j,.0,m),shirt=True)
