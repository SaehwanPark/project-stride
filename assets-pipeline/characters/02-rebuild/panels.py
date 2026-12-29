"""Red lateral sweep, heel wedge and the stitched panels of the upper."""
from atelier import UNIT, grid, paper, rail, shell, spans, swatch
from road import section
from tape import cord
from vamp import upper

# D, high and low edge around the upper.
SWEEP = [
  (-11,.60,.61),(6,.615,.653),(21,.669,.75),(29,.727,.828),(32.5,.745,.852),
  (39,.744,.862),(55,.746,.94),(72,.749,.954),(88,.802,.918),(102,.85,.915),(112,.899,.901)
]
WEDGE = [(-37,.73,.88),(-33,.62,.89),(-29,.64,.92),(-22,.775,.96),
         (-14,.864,.93),(-6,.88,.883)]


def detail(s):
  group = '02G6 Flash'
  tag = '.L' if s>0 else '.R'
  red = swatch('Streak','#dc192d','#901020')
  hem = swatch('Topstitch','#cf9a7d','#9e615c')
  def badge(k,d,curve):
    hi,lo = rail(curve,d)
    return [upper(s,d,k*(hi*(1-u)+lo*u),1.18) for u in spans(12)]
  for k in (1,-1):
    for name,path,n in (('Arch',SWEEP,54),('Heel',WEDGE,22)):
      ds = [path[0][0]*(1-u)+path[-1][0]*u for u in spans(n)]
      grid(group,name+'.flash'+str(k)+tag,[badge(k,d,path) for d in ds],
           red,reverse=s*k<0)
    cord(group,'Vamp.'+str(k)+tag,[upper(s,100-29*u*u,k*u*.67,.67)
         for u in spans(26)],.47,hem,sides=6)
    cord(group,'Throat.'+str(k)+tag,[upper(s,76-50*u,k*(.244+.27*u),.8)
         for u in spans(30)],.6,hem,sides=6)
  cord(group,'Join'+tag,[upper(s,d,0,.48) for d in (-27,-31,-33,-34,-35,-36,-36.8,-37.5)],
       .6,hem,sides=6)


def toe(s):
  group = '02G7 Tip'
  tag = '.L' if s>0 else '.R'
  # Climb from the forefoot rubber to the upper at the tip.
  keys = [(0,104,974,9),(.21,114.5,967,15),(.45,121.7,957,13),
          (.63,123.3,949,11),(.84,122.5,943,9),(1,116,933.8,6)]
  def tip(t,u):
    d,y,w = rail(keys,t)
    d -= (u*u)*(3.2+2*t)
    x = section(d)[0]
    return paper(s*(x+w*u),y+2.35*u*u,d)
  rows = [[tip(t,u*2-1) for u in spans(18)] for t in spans(23)]
  front = grid(group,'Bumper'+tag,rows,swatch('Tip','#cc1025','#8a0d1d'),reverse=s>0)
  shell(front,.51*UNIT,'#63111d')
