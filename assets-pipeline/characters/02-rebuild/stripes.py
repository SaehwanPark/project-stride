"""Scarlet's wine side inserts and the forked ivory mark on her back."""
from math import acos, cos, pi, sin

from atelier import UNIT, grid, paper, rail, spans, swatch
from jersey import front_zone, size

FRONT = [(171,31,31.8),(175,31,36.6),(182,31.5,37.4),
         (196,31.8,38.1),(211,35.6,44.2),(229,46.9,57),
         (246,54,63.1),(259,54.1,63.6),(275,49,58.7),
         (290,42.8,51.3),(312,33,40.4),(331,30.3,36.8),
         (348,31.9,38.5),(368,37.8,45.9),
         (384,44.2,53.2),(407,50.3,60.5)]
BACK = [(259,62,62.1),(269,57.7,67.1),(286,42,53.1),
        (302,31.2,40.7),(322,25.3,33.7),(336,25.2,33.2),
        (352,27.6,36.3),(375,32.9,42.3),(405,35.3,46.9)]


def white():
  return swatch('Ivory.piping','#fff4e8','#ddaeb1')


def silk(side,back,shape,offset,name,group,material,drop=False):
  rows = []
  for t in spans(max(18,round((shape[-1][0]-shape[0][0])/1.9))):
    y = shape[0][0] + (shape[-1][0]-shape[0][0])*t
    left,right = rail(shape,y)
    row = []
    for s in spans(5):
      x = min(size(y)[0]-.16,left+(right-left)*s)
      h = y
      if drop and y>380:
        h = 380 + (y-380)*(404.9-380 + 6.25*(1-2*(x/size(y)[0])**2))/(shape[-1][0]-380)
      row.append(front_zone(x*side,h,back,offset))
    rows.append(row)
  return grid(group,name,rows,material,reverse=back!=(side<0))


def insets():
  port = swatch('Port','#732032','#491627')
  for side in (-1,1):
    tag = '.L' if side>0 else '.R'
    for back,shape in [(False,FRONT),(True,BACK)]:
      rows = []
      for t in spans(62):
        y = 268 + t*119
        w,f,b = size(y)
        left,right = rail(shape,y)
        start = .5*(left+right)
        a = acos(min(1,start/w))
        row = []
        for u in spans(20):
          angle = a*(1-u)
          end = max(0,(t-.49)/.51)
          h = y - (1-u)**1.2*29.4*end**2
          x = side*size(h)[0]*cos(angle)
          p = front_zone(x,h,back)
          p.x += side*.91*UNIT*cos(angle)
          p.y += (.91 if back else -.91)*UNIT*sin(angle)
          row.append(p)
        rows.append(row)
      grid('02D3 Insets',('Rear' if back else 'Front')+'.port'+tag,
           rows,port,reverse=back!=(side<0))


def curve():
  for side in (-1,1):
    tag = '.L' if side > 0 else '.R'
    silk(side,False,FRONT,1.72,'Waist.front'+tag,'02D4 Ivory',white(),drop=True)
    silk(side,True,BACK,1.72,'Waist.back'+tag,'02D4 Ivory',white(),drop=True)


def fork_mark():
  y_shape = [(171,31,31.8),(175,28.1,37.7),(184,22.1,32.9),(199,13,25),
             (214,4.2,16.1),(223,0,11.4),(232,0,7.2),(246,0,1.5)]
  for side in (-1,1):
    tag = '.L' if side>0 else '.R'
    silk(side,True,y_shape,1.3,'Back.fork'+tag,'02D5 Y stripe',white())


def gold():
  return swatch('Championship.gold','#ffc123','#dd7619')


def dart():
  for back in (False,True):
    for s in (-1,1):
      shape = [(317,43,43.3),(330,43.8,48.1),(345,44.7,57.3),
               (356,46.6,64.4),(367,52.4,73.2),(377,62.6,83.2),
               (386,78,89.9),(387,89.8,89.9)]
      rows = []
      for t in spans(44):
        y = 317+70*t
        a,b = rail(shape,y)
        bias = (1-t)*6.3 if back else 0
        row = []
        for u in spans(7):
          angle = (a-bias+(b-a)*u)*pi/180
          x = s*size(y)[0]*sin(angle)
          p = front_zone(x,y,back)
          p.x += UNIT*s*1.58*sin(angle)
          p.y += UNIT*(1 if back else -1)*1.58*cos(angle)
          row.append(p)
        rows.append(row)
      tag = ('Back' if back else 'Front') + ('.L' if s>0 else '.R')
      grid('02D6 Dart','Dart.'+tag,rows,gold(),reverse=back!=(s<0))
