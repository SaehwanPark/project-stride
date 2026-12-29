"""Plum thigh panels, separated ivory and gold sweeps and turned leg seams."""
from math import cos, pi, sin

from atelier import UNIT, swatch
from hips import fork, thigh
from tape import cord


def length(t):
  return 539.6 - 6.5*sin(t) - 7.2*cos(t) + 3.5*sin(t)**2


def edge(side,t,rise=0,pad=2):
  return thigh(length(t)-rise,t,side,pad)


def cuffs(side):
  for t in (.16,.35,.58,.79,.92,.985,1):
    row = []
    for i in range(48):
      a = (i-4)*pi/24
      y = 502 + (length(a)-502)*t
      row.append(thigh(y,a,side,1.93+.24*t))
    yield row


def plum():
  mat = swatch('Plum','#712239','#421425')
  fork(1.92,cuffs,mat,'Scarlet.shorts','02E1 Shorts')


def turned():
  binding = swatch('Binding.plum','#57152e','#401124')
  for s in (-1,1):
    name = '.L' if s>0 else '.R'
    for y,r,tag in [(0,1.18,'Edge'),(6,.42,'Seam')]:
      positions = [edge(s,i*pi/40,y,2.36) for i in range(80)]
      cord('02E2 Hems','Leg.'+tag+name,positions,r,binding,loop=True,
           line=.45 if y == 0 else None,sides=8)


def sweep(mark,part,design,material):
  """Follow the outside of the joined garment through the fork, on both thighs."""
  import bpy
  from mathutils import Vector
  from atelier import grid, paper, rail, spans
  cloth = bpy.data.objects['Scarlet.shorts']
  for s in (-1,1):
    aim = Vector((s,0,0))
    rows = []
    for t in spans(50):
      y = design[0][0]+t*(design[-1][0]-design[0][0])
      low,high = rail(design,y)
      row = []
      for u in spans(6):
        d = low+(high-low)*u
        hit,p,n,_ = cloth.ray_cast(paper(s*151,y,d),-aim)
        if mark == 'Slash' and y>455:
          outer,inner = rail([(455,89.5,82.1),(466,87.6,80.7),(478,84.5,79.7),
                              (487,81.5,78.7),(494,77.3,77.2)],y)
          x = inner*u + outer*(1-u)
          hit,end,normal,_ = cloth.ray_cast(paper(s*x,y,152),Vector((0,1,0)))
          alpha = min(1,(y-455)/9)
          p,n = p.lerp(end,alpha),n.lerp(normal,alpha)
        if not hit:
          raise ValueError((mark,s,y,d))
        row.append(p+UNIT*.48*n)
      rows.append(row)
    grid(part,mark+('.L' if s>0 else '.R'),rows,material,reverse=s>0)


def slash():
  from stripes import white
  sweep('Slash','02E3 Slash',[
    (403,-15,-14.85),(421,-4,8),(437,13,30),(446,30,46),
    (455,44,56),(465,53.3,61),(473,60.6,66.5),(480,68,72.3),
    (485,74.8,77.5),(490,80.6,82.6),(494,85.4,85.55)
  ],white())


def yellow():
  from stripes import gold
  sweep('Chisel','02E4 Yellow',[
    (450,6.8,6.95),(464,13,30),(479,22,48),(494,37,64),
    (509,55,76),(520,70,82.6),(528,81,86.2),(532,87.5,87.65)
  ],gold())
  # The rear turn is visible in the original back view but hidden by the arm
  # in its side view. Both ends start at the same outer junction.
  sweep('Chisel.turn','02E4 Yellow',[
    (450,6.8,6.95),(461,1.8,12.4),(470,0,9.7),
    (484,-4.5,4),(497,-9,-1.5),(513,-13.4,-8.3),
    (529,-16.5,-14.1),(537,-17,-16.85)
  ],gold())


def stitches():
  import bpy
  from mathutils import Vector
  from atelier import paper, rail, spans
  cloth = bpy.data.objects['Scarlet.shorts']
  mat = swatch('Seam.plum','#51142c','#341321')
  for back in (False,True):
    tag = 'back' if back else 'front'
    n = Vector((0,1 if back else -1,0))
    def lift(x,h):
      ok,p,normal,_ = cloth.ray_cast(paper(x,h,0)+n*.42,-n)
      if not ok:
        raise ValueError((x,h))
      return p + normal*UNIT*.33
    cord('02E5 Tailor','Waist.'+tag,[lift(0,401+77*t) for t in spans(39)],
         .48,mat,sides=6)
    for s in (-1,1):
      if back:
        marks = [(2,477),(19,484),(42,486),(69,482),(90,476)]
      else:
        marks = [(3,479),(15,469),(37,456),(62,447),(81,440)]
      line = []
      for u in spans(45):
        x = marks[0][0]+(marks[-1][0]-marks[0][0])*u
        y, = rail(marks,x)
        line.append(lift(s*x,y))
      cord('02E5 Tailor','Panel.'+tag+('.L' if s>0 else '.R'),line,.56,mat,sides=6)
