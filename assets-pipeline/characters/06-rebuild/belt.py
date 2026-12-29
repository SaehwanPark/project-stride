"""Raised vee in front and a shorter gathered back, with turned hems."""
from math import cos,sin,pi
from tracing import TAU,span,unit,weave,border,mix,ramp
from seat import BOWL
from plumb import bell,RIB
from raglan import LIME,DARK
from colours import dye,gradient,colour


def limits(a):
  q=cos(a)
  top=296.9+((1.-abs(sin(a)))**.781*21.71 if q>0. else q*q*10.51)
  bottom=345.8+(17.73 if q>0 else 1.58)*q*q
  return top,bottom


def fit(a,y):
  q=cos(a)
  edge,tip,rear,_=BOWL(y)
  if y<330.:
    w,f,b,_=RIB(y)
    edge=max(w+1.64,edge)
    tip=max(f+1.78,tip)
    rear=min(b-1.74,rear)
  height=(tip-rear)*.5
  z=(tip+rear)*.5
  return edge,height,z


def creases(a,y):
  q=cos(a)
  line=y-304.2-(16.4 if q>0. else 6.84)*(1.-abs(sin(a)))
  lines=bell(line-2.4,3.8)-.67*bell(line-6.74,2.49)
  wave=bell(line-13.7-.075*sin(a)*16.,4.3)-.51*bell(line-18.14,3.27)
  return 1.41*lines+wave*(.53+.91*abs(sin(a)) if q>=0 else 1.76)


def body(a,t,pad):
  y=mix(*limits(a),t)
  w,h,z=fit(a,y)
  fold=creases(a,y)*ramp(.0,.19,t)
  edge=pad+2.97+fold+1.42*bell(t-1,.135)
  v=(sin(a)*(w+edge),y,z+cos(a)*(h+edge))
  return v,fold


def make():
  c=unit('AQ Waist')
  rows=[]
  hues=[]
  levels=[(0.,-4.83),(0.,-1.16)]+[(s,0.) for s in span(47)]+[(1.,-.82),(1.,-6.04)]
  for t,pad in levels:
    row=[]
    for step in span(132,True):
      a=step*TAU
      vert,fold=body(a,t,pad)
      row.append(vert)
      lit=.51+.14*fold+.21*bell(t-.79,.39)
      if pad<-1:
        lit=.04
      hues.append((mix(colour('#B9E311'),colour('#E6FF48'),lit),
                   mix(colour('#8AC111'),colour('#D8FA23'),.22+.63*lit)))
    rows.append(row)
  wrap=weave(c,'Lemon',rows,dye(*LIME,'ramp'),circ=True,belt=True)
  gradient(wrap,hues)
  border(c,wrap,.697,DARK)
