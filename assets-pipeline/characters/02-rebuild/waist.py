"""Athletic training layer, from the collar to both iliac crests."""
from math import cos, pi, sin
from atelier import UNIT, grid, paper, rail, shell, spans
from upper import CAGE, fabric

MID = [
  (309,56,76,-6),(319,53.5,76,-2),(332,52.5,75.7,0),
  (346,54,75.6,0),(360,58,77,-3),(375,65,79,-10),
  (389,71,81,-19),(402,75,82,-25),(412,77,82,-29)
]


def contours(y):
  return rail(CAGE[:-1]+MID, y)


def waist():
  rows = []
  for y in (284,291,299,307,315,322,329,337,344,351,360,370,380,389,397,405):
    w,a,b = contours(y)
    row = []
    pad = min(1,max(0,(y-284)/16))*1.3
    for i in range(64):
      angle = i*pi/32
      c = cos(angle)
      d = (a+b)/2 + (a-b+2*pad)*c/2
      row.append(paper((w+pad)*sin(angle),y,d))
    rows.append(row)
  ob = grid('02A2 Core','Core',rows,fabric(),wrap=True)
  shell(ob,UNIT*.75,'#531b2b')


def training():
  rows = []
  for t in spans(45):
    row = []
    for i in range(80):
      angle = i*pi/40
      c,s = cos(angle),sin(angle)
      neck = 175 + (27 if c > 0 else 11)*c**4
      y = neck + t*(399 + 5*abs(c) - neck)
      w,a,b = contours(y)
      pad = 2.4
      d = (a+b)/2 + (a-b+2*pad)*c/2
      row.append(paper((w+pad)*s,y,d))
    rows.append(row)
  ob = grid('Practice','Training.top',rows,fabric(),wrap=True)
  shell(ob,UNIT*.9,'#521426')
