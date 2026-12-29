"""Racerback cut. Front and back panels meet over each shoulder and at the ribs."""
from math import cos, exp, pi, sin, sqrt

from atelier import UNIT, grid, paper, rail, shell, spans, swatch
from waist import contours

# Seam stations, front width / neck drop, rear width / back neck drop.
CUT = [(170,31.6,31.5,31.6,9.6),(174,40,31.3,40,10),
       (177,43.6,31,41,9.5),(181,44.1,29.8,38.8,9),
       (189,44.9,26,35.5,7.5),(201,46.5,20,34,5.6),
       (214,51.4,14,34.5,2.6),(225,59,9,37.8,1.2),
       (236,65,5,42,0),(246,67.3,2,49,0),
       (257,68,0,59,0),(264,68,0,65,0),(270,68,0,68,0)]
STATIONS = [170,171,172,173,174,175,176,177.5,179,181,184,187,190,194,198,
            202,206,211,216,221,226,231,236,240,244,248,252,256,260,263,
            265,267,269,270]+list(range(273,405,3))+[405]


def size(y):
  w,f,b = contours(y)
  extra = 3.6 + 1.9*exp(-((y-251)/26)**2) + 2.6*exp(-((y-391)/20)**2)
  overlap = max(0,min(1,(y-374)/37))
  ease = overlap*overlap*(3-2*overlap)
  return w+extra+1.85*ease,f+extra+1.3*ease,b-extra-8.4*ease


def drape(y,u):
  return 6.3*max(0,min(1,(y-382)/23))**2 * cos(pi*u)


def front_zone(x,y,back,pad=0):
  w,f,b = size(y)
  c = sqrt(max(0,1-(x/w)**2))
  sign = -1 if back else 1
  # Slight bias-cut folds under the ribs. All attached panels follow this section.
  u = abs(x)/w
  crease = y + 9.7*u - x*.14
  folds = (1.6*exp(-((crease-351)/4.6)**2) + 1.4*exp(-((crease-371)/5.8)**2)
           - .81*exp(-((crease-361)/4.5)**2) + 1.14*exp(-((y-387-5*u)/4.2)**2))
  return paper(x,y,(f+b)*.5 + sign*((f-b)*c*.5+pad+folds*c))


def point(y,u,back=False,extra=0):
  w,_,_ = size(y)
  f,front,r,rear = rail(CUT,y)
  edge,drop = (r,rear) if back else (f,front)
  if y>=270:
    edge,drop = w,0
  x = min(w,edge)*sin(u*pi/2)
  height = y+drop*(1-abs(u)**3) + drape(y,u)
  if y>=270:
    x = size(height)[0]*sin(u*pi/2)
  return front_zone(x,height,back,extra)


def red():
  return swatch('Scarlet.knit','#da2430','#911328')


def panels():
  for back in (False,True):
    mesh = [[point(y,2*u-1,back) for u in spans(80)] for y in STATIONS]
    ob = grid('02D1 Body panels','Yoke.back' if back else 'Yoke.front',
              mesh,red(),reverse=back)
    shell(ob,UNIT*.74,'#511322')


def binding():
  from tape import cord
  bias = swatch('Red.binding','#bb1725','#741427')
  group = '02D2 Binding'
  for y,tag,r in ((170,'Scoop',2.05),(405,'Tail',1.26)):
    ring = [point(y,2*t-1) for t in spans(96)]
    ring += [point(y,1-2*t,True) for t in spans(96)]
    cord(group,tag,ring,r,bias,loop=True,line=.58)
  for s in (-1,1):
    path = [point(y,s) for y in STATIONS if y <= 270]
    path += [point(y,s,True) for y in reversed(STATIONS) if y <= 270]
    cord(group,'Racerback.'+('L' if s==1 else 'R'),path,2.04,bias,loop=True,line=.66)
  thread = swatch('Stitch.red','#a71127','#721225')
  hem = [point(398,2*t-1,False,.46) for t in spans(96)]
  hem += [point(398,1-2*t,True,.46) for t in spans(96)]
  cord(group,'Topstitch',hem,.43,thread,loop=True,sides=6)
