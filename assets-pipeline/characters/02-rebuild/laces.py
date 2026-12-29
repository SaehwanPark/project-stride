"""Separate tongue, punched eyestays and crossed cords."""
from math import cos, pi, sin
from atelier import UNIT, grid, paper, rail, shell, spans, swatch
from road import section
from tape import cord
from vamp import upper


def tongue(s):
  tag = '.L' if s>0 else '.R'
  group = '02G8 Tongue'
  red = swatch('Tongue','#e4222d','#a51020')
  # Rounded red tab. Its cream centre continues into the vamp.
  yoke = [
    (20,5,895),(23,11.5,887),(26,14,886),(29,15,886.6),(34,16.3,889),
    (39,16,895),(43,15.8,899.4),(50,14.9,907.6),(55,13,912),
    (61,12.4,916.8),(71,12,925)
  ]
  def saddle(d,u,h=0):
    w,y = rail(yoke,d)
    x = section(d)[0]
    return paper(s*(x+w*u),y+7.4*u*u-h,d)
  ds = [20+i for i in range(52)]
  rows = [[saddle(d,u*2-1) for u in spans(24)] for d in ds]
  body = grid(group,'Tab'+tag,rows,red,reverse=s<0)
  shell(body,.79*UNIT,'#60151a')
  rows = [[saddle(d+u*u*3.3,.69*u,.85) for u in [2*t-1 for t in spans(20)]]
          for d in range(39,68)]
  grid(group,'Underlay'+tag,rows,swatch('Eye.stay','#fff1d8','#d1ab93'),reverse=s<0)


EYES = [(36,.339),(46,.310),(56,.271),(65,.25),(72,.225)]


def eyelets(s):
  tag = '.L' if s>0 else '.R'
  group = '02G9 Eyes'
  lining = swatch('Punch','#89171b','#59111a')
  for k in (1,-1):
    for i,(d,t) in enumerate(EYES):
      path = [upper(s,d+1.86*sin(a*pi*2),k*(t+.05*cos(a*pi*2)),1.28)
              for a in spans(16)]
      cord(group,'Eye.'+str(k)+'.'+str(i)+tag,path,.88,lining,loop=True,sides=6)


def crossed(s):
  group='02G10 Laces'
  tag='.L' if s>0 else '.R'
  def weave(i,j,k,lift):
    a,ta = EYES[i]
    b,tb = EYES[j]
    path = []
    for u in spans(22):
      d = (1-u)*a + u*b
      rise = sin(u*pi)**.75
      point = upper(s,d,k*((1-u)*ta-u*tb),.66+rise*lift)
      point.z += UNIT*rise*max(0,(55-d)/4)
      path.append(point)
    cord(group,'Lace.'+str(k)+'.'+str(i)+tag,path,1.68,
         swatch('Wax.'+str(k),'#e82030' if k>0 else '#be1020','#770e17'),line=.5)
  weave(4,4,1,2.65)
  for i in range(4):
    weave(i,i+1,-1,2.1)
    weave(i,i+1,1,5.4)
  # Small doubled loop over the highest two eyelets.
  for k in (-1,1):
    loop = [(0,895,40),(8,892,38),(16,892,34),(20,893,35),
            (20.7,895,38),(18,896,40),(14,895,41),(7,893,39),(0,894,38)]
    path = [paper(s*(104+k*x),y,d) for x,y,d in loop]
    cord(group,'Knot.'+str(k)+tag,path,1.95,swatch('Wax.1','#e82030','#770e17'),line=.5)
