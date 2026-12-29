"""08H. Two fine strokes on the tip. There is no painted nostril or philtrum."""
from math import sin,pi
from grid08 import group,fabric,mix,steps
from tint08 import cell
from wedge import surface


def draw():
  c=group('H','Nose')
  for label,lo,hi,x,shift,width,tint in [('Dark',112.29,117.78,-.04,.19,.75,'#762D29'),
      ('Light',107.09,111.46,.02,.12,1.04,'#FFE2BC')]:
    sheet=[]
    for t in steps(20):
      y=mix(lo,hi,t)
      a=x+shift*t+.116*sin(pi*t)
      w=width*sin(pi*t)**.528
      sheet.append([surface(a+w*(k-.5),y,.205) for k in steps(4)])
    fabric(c,'Dash '+label,sheet,cell(tint))
