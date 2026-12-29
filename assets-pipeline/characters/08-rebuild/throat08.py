"""08V. Short neck behind the jaw, with shadow through the bob."""
from math import sin,cos,tau
from grid08 import group,fabric,lining,gate,mix,steps,Rail,spot
from tint08 import cell,rgb,tints


def draw():
  c=group('V','Nape')
  band=Rail((109.,20.,-.35,18.),(124.,22.71,1.9,20.1),
            (139.,22.13,.15,22.64),(154.,22.48,.0,24.6),
            (166.,23.3,.0,25.98),(181.,37.44,1.7,30.54),(196.,64.,1.3,32.41))
  shade=rgb('#AA4936')
  warm=rgb('#F69468')
  deep=rgb('#86332E')
  dark=[]
  light=[]
  rows=[]
  for v in steps(40):
    t=mix(109.,196.,v)
    w,d,h=band(t)
    row=[]
    for u in steps(64,False):
      a=tau*u
      s=sin(a)
      q=cos(a)
      rim=spot(abs(s)-.683+.011*(t-142.),.117)*gate(t,128.,154.)
      row.append((s*(w+.612*rim),t,d+q*(h+.733*rim)))
      n=gate(t,124.+7.*q,155.+4.4*q)
      light.append(mix(shade,warm,n*(.875+.125*rim)))
      dark.append(mix(deep,shade,n))
    rows.append(row)
  neck=fabric(c,'Throat',rows,cell('#F69468','#AA4936','wash'),loop=True)
  tints(neck,light,dark)
  lining(c,neck,.71)
