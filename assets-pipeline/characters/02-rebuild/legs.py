"""Aoi's quadriceps, patella, tibia, soleus and Achilles chain."""
from math import cos, exp, pi, sin

from atelier import UNIT, grid, paper, rail, shell
from hips import thigh
from upper import dermis, polish


def hem(side):
  for y in (510,520,522):
    yield [thigh(y,(i-4)*pi/24,side,1.75) for i in range(48)]


KNEE = [
  (637,64.5,28.3,66.4,-9.6),(645,65.5,27.8,65.1,-9.1),
  (651,66.3,27.4,64.2,-9),(659,67.2,26.5,62,-9.7),
  (669,69.7,25.7,58.8,-12.7),(676,72.1,25,57,-15.8),
  (685,76.4,24.7,54,-21.6),(694,78.1,26.5,51.5,-25)
]


def kneecap(y,t,side):
  x,w,f,b = rail(KNEE,y)
  s,c = sin(t),cos(t)
  cap = exp(-((y-652)/16)**2-(s/.46)**2)
  flat = exp(-((y-664)/9)**2)
  tendon = exp(-((y-684)/22)**2 - (s/.28)**2)
  if c>0:
    f += 4.7*cap + 2.7*tendon
  else:
    b += 3.3*exp(-((y-661)/12)**2 - (s/.56)**2)
  x += (w + 1.4*flat)*s
  d = (f+b)/2 + c*(f-b)/2 + 1.7*s
  return paper(x*side,y,d)


CALF = [
  (686,76.5,25,54,-22),(694,78.1,26.5,51.5,-25),
  (705,80.2,30.2,50.1,-29.4),(720,82.3,34.4,48.5,-33.4),
  (738,84.7,36.4,46.4,-34.2),(754,87.3,35.6,43.8,-32.1),
  (770,89,32.2,39.4,-28.3),(790,91,26,33.6,-22.8),
  (808,93.6,21.8,29.1,-18.2),(825,96.1,19,27.6,-16.3),
  (845,98.4,16.6,26,-16.1),(861,100,15.2,25.4,-16.5),
  (879,101.5,15.4,25.8,-17.5),(894,102.2,16.4,26.5,-19),
  (906,103,16.3,29,-19.8)
]


def calf(y,t,side,pad=0):
  x,w,f,b = rail(CALF,y)
  s,c = sin(t),cos(t)
  # Higher lateral head and the lower medial bulge are offset along the leg.
  lateral = exp(-((y-729)/27)**2 - ((s-.56)/.46)**2)
  medial = exp(-((y-751)/29)**2 - ((s+.62)/.48)**2)
  if c < 0:
    b -= 5.4*lateral + 5.7*medial
    b -= 3.3*exp(-((y-831)/46)**2-(s/.18)**2)
  else:
    f += 2.38*exp(-((y-721)/57)**2-((s+.1)/.26)**2)
  ankle = exp(-((y-886-4*s)/6)**2 - (c/.32)**2)
  x += (w+pad+1.5*ankle)*s + lateral - medial
  d = (f+b)/2 + c*((f-b)/2+pad) + 1.7*s
  return paper(side*x,y,d)


def legs(side,stage):
  heights = (494,501,510,517,525,533,542,553,565,577,589,598,608,616,623,631,637,643)
  rows = [[thigh(y,i*pi/24,side) for i in range(48)] for y in heights]
  if stage != 'thigh':
    rows.extend([kneecap(y,i*pi/24,side) for i in range(48)]
                for y in (646,650,654,658,662,666,670,675,681,686,692))
  if stage not in ('thigh','knee'):
    rows.extend([calf(y,i*pi/24,side) for i in range(48)]
                for y in (695,701,709,717,727,738,748,758,768,780,793,806,
                          819,832,844,856,868,877,882,886,890,895,901,906))
  tag = 'L' if side > 0 else 'R'
  ob = grid('02C2 Legs','Quadriceps.'+tag,rows,dermis(),wrap=True,close=True,
            reverse=side<0)
  polish(ob)
  shell(ob,UNIT*.83,'#692226')
