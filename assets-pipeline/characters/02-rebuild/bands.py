"""Low scarlet sweatbands with two tighter courses of knit at either end."""
from math import cos, pi, sin
from atelier import UNIT, grid, paper, rail, shell, swatch
from tape import cord

WRAP = [(425,144,22,13.4,17.4),(427,144.6,22.3,15,19.7),
        (431,145.7,22.6,15.6,20.1),(436,147,23,15.2,19.5),
        (440,148,23.1,14.5,19.3),(448,150,23.7,14.45,19.3),
        (453,151,24.4,15.6,20.2),(457,152.2,24.5,15.3,19.8),
        (461,153.1,24.6,15.85,20.6),(463,153.6,24.7,15.7,20),
        (464,153.7,24.7,13.9,18.7)]


def at(s,y,t,pad=0):
  x,d,w,h = rail(WRAP,y)
  u,v = sin(t),cos(t)
  h1 = y - 4.2*u + .65*v + .65*sin(t*3 + y*.21)
  x1 = x + (w+pad)*u + (.37-(y-425)*.041)*v
  return paper(s*x1,h1,d+(h+pad)*v+1.96*u)


def wrists():
  jersey = swatch('Cuff.red','#d31e2c','#850f22')
  thread = swatch('Cuff.trim','#aa1020','#741121')
  for s in (1,-1):
    side = '.L' if s>0 else '.R'
    band = '02F1 Wrist'
    rows = [[at(s,y,i*pi/28) for i in range(56)] for y in range(425,465)]
    ob = grid(band,'Band'+side,rows,jersey,wrap=True,reverse=s<0)
    shell(ob,UNIT*.79,'#6a1421')
    for end in (429,459):
      path = [at(s,end,i*pi/28,.15) for i in range(56)]
      cord(band,'Roll.'+str(end)+side,path,.53,thread,loop=True,sides=6)
