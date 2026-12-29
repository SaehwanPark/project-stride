"""Horizontal ankle ribbing and longitudinal sections through the water shoe."""
from math import pi,cos,sin,exp
from tracing import TAU,span,BOTH,unit,Rows,mix,ramp,border,weave
from plumb import roundel,bell
from colours import dye

SLATE='#3A4249'
SEA='#008A86'
DIVE='#00575B'
GUM='#023B41'
PAPER=('#F8F8F6','#C9CECC')
# centre, width, top and back in the frontal stance.
RIBS=Rows([(788.,98.21,16.89,19.84,-24.65),
           (793.,98.32,18.48,21.39,-25.06),
           (802.33,98.4,18.68,23.14,-24.92),
           (809.73,98.42,18.62,24.25,-25.37),
           (817.91,98.56,18.93,28.26,-25.5),
           (824.18,99.01,18.52,32.64,-24.53),
           (831.79,99.22,15.91,41.24,-20.71)])


def sock():
  c=unit('AV Socks')
  for k,j in BOTH:
    rows=[]
    for y,pad in [(789.54,-2.96),(788.87,-1.21),(789.19,.06)]+[
        (mix(790.,830.21,t),0.) for t in span(36)]:
      mid,w,fore,rear=RIBS(y)
      row=[]
      for s in span(112,True):
        a=s*TAU
        h=y-.57*sin(a)+cos(a)*.66
        d=(.141*cos(a*28)+.59*bell(y-790.47,1.49))*ramp(804.,795.,h)+pad
        x,_,z=roundel(a,w+d,fore+d,rear-d,h,mid)
        row.append((j*x,h,z))
      rows.append(row)
    rib=weave(c,'Short sock '+k,rows,dye(*PAPER),circ=True,flip=j<0,ankle=k)
    border(c,rib,.5,SLATE)
