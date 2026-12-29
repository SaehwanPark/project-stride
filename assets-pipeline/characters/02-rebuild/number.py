"""Sloped 02 cut as two outlined paths, on the chest and the back."""
from math import cos, pi, sin

from atelier import grid, rail, spans, swatch
from jersey import front_zone


def zero():
  # An outside and inside rounded rectangle. Each long side follows the fabric.
  ends = [(6.3,6.3,180),(19.5,6.3,270),(19.5,38.5,0),(6.3,38.5,90)]
  trace = []
  for j,(x,y,angle) in enumerate(ends):
    for s in spans(8):
      a = (angle + 90*s)*pi/180
      dx = 1.6 if x<13 else -1.6
      dy = 1.6 if y<20 else -1.6
      trace.append((x+6.3*cos(a),y+6.3*sin(a),x+dx+1.45*cos(a),y+dy+1.45*sin(a)))
  return trace+[trace[0]]


def two():
  return [
    (0,11,7.8,11),(0,5.9,7.8,8.5),(1.1,2.8,8.1,7.9),
    (3.8,.57,8.6,7.6),(6.8,0,9.2,7.4),(19,0,17,7.4),
    (22.3,.55,17.6,7.6),(24.8,2.6,18,8.2),(25.7,5.5,18.1,9.1),
    (25.7,12.4,18.1,12.4),(25.5,15.5,17.9,13.5),
    (24.4,18.1,17.2,14.6),(21.7,20.8,15.1,15.9),
    (10,29.4,4.3,23.9),(8.45,31.1,1.7,26.9),
    (8.1,33.4,.48,29.5),(8.1,37.1,0,34.1),(8.3,37.1,0,44.8),
    (25.8,37.1,25.8,44.8),
  ]


def bib(back=False):
  paint = swatch('Number','#fff6ec','#e8c5c5')
  def pos(p,d):
    x,y = p
    tilt = (22-y)*.186
    x = (x+d+tilt)*(-1 if back else 1)
    return front_zone(x,y+(251 if back else 224),back,.91)
  for name,pattern,delta in [('Zero',zero(),-28.8),('Two',two(),2.8)]:
    rows = []
    for a,b in zip(pattern,pattern[1:]):
      steps = 1 + int(max(abs(x-y) for x,y in zip(a,b))/2)
      for i in range(steps):
        x,y,u,v = [s + (t-s)*i/steps for s,t in zip(a,b)]
        rows.append([pos((x + (u-x)*r,y + (v-y)*r),delta) for r in spans(4)])
    x,y,u,v = pattern[-1]
    rows.append([pos((x+(u-x)*r,y+(v-y)*r),delta) for r in spans(4)])
    tag = '.back' if back else '.chest'
    ob = grid('02D8 Back print' if back else '02D7 Chest print',
              name+tag,rows,paint,reverse=True)
    # Maintain the same front face around the lower corner of the 2.
    for p in ob.data.polygons:
      if p.normal.y * (1 if back else -1) < 0:
        p.flip()
    ob.data.update()
