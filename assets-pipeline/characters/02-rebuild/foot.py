"""Socked foot inside the S32 shoe. No exposed toes are present on the sheet."""
from math import cos, pi, sin

from atelier import UNIT, grid, paper, rail, shell, spans, swatch
from upper import polish

# forward, x in sole, width, dorsal height, plantar height in drawing units
LAST = [
  (-28,103,1.2,926,931),(-26.5,103,8,914,942),(-23,103,14,902,948),
  (-18,103,17.9,893,952),(-12,103,19.4,886,954),
  (0,103,19.8,880,954),(13,103.5,18.7,881,952),
  (22,104,18.2,894,949),(30,104.4,18.8,907,948),
  (43,105,19,917,950),(57,106,22,924,955),(68,107,24.4,928,957),
  (78,107.4,25.5,930,957),(90,107.6,24,933,955),
  (99,106.6,20.8,935,951),(105,103,12,936,947),(108,100,1,940,943)
]


def last(side,depth,t):
  x,w,a,b = rail(LAST,depth)
  s,c = sin(t),cos(t)
  peak = (a+b)*.5
  y = peak - (b-a)*.5*(c**.84 if c>0 else -(-c)**.56)
  return paper((x+w*s)*side,y,depth)


def feet(side):
  tag = 'L' if side==1 else 'R'
  depths = sorted([a[0] for a in LAST]+[-21,-5,6,17,27,50,63,72,96,102])
  rows = [[last(side,d,i*pi/16) for i in range(32)] for d in depths]
  mat = swatch('Practice.sock','#e3dad0','#ab8e8b')
  ob = grid('02C3 Last','Last.'+tag,rows,mat,wrap=True,close=True,reverse=side<0)
  polish(ob)
  shell(ob,UNIT*.76,'#663333')
