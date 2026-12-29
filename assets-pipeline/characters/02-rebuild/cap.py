"""Scarlet's uneven hairline and the short wine-coloured layer below the bob."""
from math import cos, pi, sin

from atelier import FACE, grid, portrait, rail, shell, spans, swatch

# Y, width, lateral centre, front, side, occiput
CAP = [(14,1,-6,11,10,9),(16,20,-7,41,10,-21),(22,40,-8,56,9,-44),
       (35,61,-8,78,8,-72),(56,78,-6,101,6,-95),
       (82,87,-4,115,4,-111),(106,89,-2,118,2,-118),
       (130,87,0,116,1,-116),(152,82,0,110,-3,-111),
       (174,77,-1,98,-6,-101),(195,62,-1,75,-5,-76),
       (212,44,-1,62,5,-54),(222,31,-1,50,10,-37)]
# Hairline at successive temples, mastoid processes and nape.
CUT = [(-180,204),(-145,193),(-125,171),(-108,144),(-98,133),
       (-85,132),(-78,140),(-65,158),(-58,133),(-38,105),
       (-19,98),(0,89),(14,82),(22,92),(29,96),(39,109),
       (49,123),(55,148),(60,144),(75,129),(94,130),
       (106,145),(117,166),(135,186),(152,200),(180,204)]


def scalp(deg, y):
  a = deg*pi/180
  r,x,fore,mid,back = rail(CAP,y)
  c = cos(a)
  z = mid + ((fore-mid)*c**.68 if c>0 else (mid-back)*c)
  return portrait(x + r*sin(a), y, z)


def roots():
  azimuth = [i*3 - 180 for i in range(120)]
  def level(i,t):
    end, = rail(CUT,i)
    return scalp(i,14 + (end-14)*t**1.47)
  rows = [[level(i,t) for i in azimuth] for t in spans(42)]
  pole = portrait(0,118,3)
  for k in [0.97,0.87,0.6,0.24]:
    rows.append([pole + k*(level(i,1)-pole) for i in azimuth])
  obj = grid('02K Hairline','Burgundy.cap',rows,
             swatch('Carmine','#7f1e21','#491420'),wrap=True,close=True)
  shell(obj,FACE*1.15,'#4c1019')
