"""06. Take horizontal sections from the front and the left-facing profile.
Unit is a pixel on the concept sheet. Fore is relative to the line x=677.
"""
from math import sin,cos,exp,pi,sqrt
from tracing import TAU,Rows,unit,weave,mix,ramp,border,span,BOTH
from colours import dye
from melon import DERMIS,TAN,INK

COLUMNS=Rows([(92.5,21.1,13.12,-29.5),(109.4,23.08,18.76,-30.62),
              (127.6,20.45,14.95,-28.79),(143.26,19.74,13.43,-29.54),
              (151.6,22.83,12.11,-31.19),(160.8,34.41,10.06,-34.38),
              (171.09,56.42,18.34,-34.96)])


def bell(delta,r):
  return exp(-(delta/r)**2)


def roundel(az,w,front,back,y,centre=0.):
  return centre+w*sin(az),y,(front+back)*.5+(front-back)*cos(az)*.5


def throat():
  c=unit('V Neck')
  lines=[]
  for t in span(41):
    y=mix(92.5,171.09,t)
    w,lead,nape=COLUMNS(y)
    row=[]
    for p in span(48,True):
      az=p*TAU
      x,_,z=roundel(az,w,lead,nape,y)
      scm=bell(abs(x)-13.+(y-127)*.179,4.51)*ramp(.1,.6,cos(az))
      row.append((x,y,z+.76*scm))
    lines.append(row)
  skin=weave(c,'Neck',lines,dye(DERMIS,TAN),circ=True)
  border(c,skin,.57,INK)
