"""Aoi's paneled racing upper, with a real ankle opening and an upswept tip."""
from math import copysign, cos, pi, sin
from atelier import UNIT, grid, paper, rail, shell, spans, swatch
from road import section

# D, half-width, y of topline and its offset from the axis.
UPPER = [
  (-37.5,1,930,0),(-36.8,7,917,0),(-34,14,906,0),(-31,18.8,899,0),
  (-28,21,897,0),(-25.5,22.1,896,6),(-22,22.8,897,11),(-16,23.7,902,16),
  (-5,24,910.5,19.7),(7,23.6,913.5,19.9),(15,23.2,912.5,18.8),
  (21,22.4,909,16.7),(26,22.4,902,12.3),(30,22.6,893,8.2),
  (32.5,22.8,892,0),(37,23.2,897,0),(44,24,905,0),(55,26,913.5,0),
  (65,28.2,921,0),(75,29.6,925,0),(89,29.8,927.4,0),(98,27.1,929,0),
  (107,23.7,930.2,0),(113,18.5,932,0),(117,11,936,0),(119,3,941,0)
]
FRAMES = sorted(set([p[0] for p in UPPER]+list(range(-35,118,3))))


def upper(s,d,t,pad=0):
  x,_,rim,_ = section(d)
  w,h,c = rail(UPPER,d)
  angle = abs(t)*pi*.61
  o = sin(angle)
  u = c+o*(w+pad-c)
  f = cos(angle)
  y = h+(rim+3-h)*(1-f**.83)*.77 if f>0 else rim+3+(rim+3-h)*(-f*.68-.23)
  return paper(s*(x+(copysign(u,t))),y-f*pad,d)


def vamp(s):
  tag = '.L' if s>0 else '.R'
  mat = swatch('Upper','#ffead2','#cea090')
  group = '02G4 Upper'
  for k in (1,-1):
    # Separate quarters share the centreline from the throat to the front.
    rows = [[upper(s,d,k*u) for u in spans(18)] for d in FRAMES]
    body = grid(group,'Quarter.'+str(k)+tag,rows,mat,reverse=s*k<0)
    shell(body,.75*UNIT,'#6a262c')
  for d in (-37.5,119):
    rows = [[upper(s,d,-u),upper(s,d,u)] for u in spans(18)]
    grid(group,'Cap.'+str(d)+tag,rows,mat,reverse=(s<0)!=(d<0))


def binding(s):
  from tape import cord
  tag = '.L' if s>0 else '.R'
  group = '02G5 Collar'
  edge = swatch('Binding','#df1c2d','#870c1a')
  for k in (1,-1):
    def bind(d,u):
      width, = rail([(-34,0),(-32,.27),(-28,.43),(-23,.42),(-8,.46),
                    (9,.44),(23,.39),(33,.38),(39,.26),(45,0)],d)
      return upper(s,d,k*u*width,1.25)
    depths = [d for d in FRAMES if -34<=d<45]+[45]
    rows = [[bind(d,u) for u in spans(9)] for d in depths]
    grid(group,'Counter.'+str(k)+tag,rows,edge,reverse=s*k<0)
    cord(group,'Roll.'+str(k)+tag,[bind(d,0.) for d in depths if -29<=d<34],
         2.2,edge,line=.5)
