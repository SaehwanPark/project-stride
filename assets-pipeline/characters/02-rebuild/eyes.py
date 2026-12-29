"""Long corners, amber core and a restrained sideways glance for Aoi."""
from dataclasses import dataclass
from math import exp, sqrt

from atelier import rail, swatch
from linework import stroke

# x, upper lid, lower lid from face-01
RIM = [(16.5,162.0,162.2), (22,157,164.2), (30,153.1,165.8),
       (37,150.8,165.7), (44,149.5,164.5), (50,149.1,160.2),
       (54.5,148.3,151.4), (55.4,148,148.3)]


@dataclass(frozen=True)
class Look:
  glance: float = 0
  close: float = 0
  narrow: float = 0
  alert: float = 0
  joy: float = 0
  breath: float = 0
  smile: float = 0
  grit: float = 0
  wink: float = 0


def lid(x, how):
  a,b = rail(RIM,x)
  arch = exp(-((x-35)/15)**2)
  a += (2.4*how.narrow - 5*how.alert)*arch
  b -= (2.5*how.narrow - 0.8*how.alert + 2*how.joy)*arch
  relaxed, happy = rail([(16,162,162),(24,164,156),(35,165,152),
                        (44,164.7,153),(52,161,155.3),(56,158,155)],x)
  line = relaxed + (happy-relaxed)*how.joy
  mid = (a+b)*0.5*(1-how.close) + line*how.close
  gap = max(.12, (b-a)*(1-how.close))
  return mid-gap/2, mid+gap/2


def vault(x,y):
  return 0.64 + 1.35*exp(-((x-36)/16)**2 - ((y-157)/16)**2)


def sclera(side, how):
  bounds = (16.5,55.4,lambda x: lid(x,how))
  ob = stroke('02C Socket', 'Sclera', side, bounds, swatch('Ivory','#fff9ec'),
              vault, cols=36, rows=8)
  ob.data.materials.append(swatch('Lid.shadow','#e4c4af'))
  for p in ob.data.polygons:
    if p.index < 72:
      p.material_index = 1


def disc(side, how, name, color, u, v, rx, ry, offset):
  # Clip the curved lens to the aperture, including during a blink.
  cx = 34.4 + side*how.glance + u
  cy = 155.25 + 1.4*how.narrow + v
  def cut(x):
    wh = sqrt(max(0, 1-((x-cx)/rx)**2)) * ry
    a,b = lid(x,how)
    top = min(b, max(a, cy-wh))
    bottom = min(b, max(a, cy+wh))
    return top, bottom
  bounds = (cx-rx, cx+rx, cut)
  return stroke('02D Amber', name, side, bounds, swatch(name,color),
                lambda x,y: vault(x,y) + offset, cols=24 if rx > 4 else 12, rows=5)


def amber(side,how):
  disc(side,how,'Limbus','#4b211b',0,0,9.4,9.5,0.24)
  disc(side,how,'Copper','#973c16',0,0,8.0,8.3,0.4)
  disc(side,how,'Amber','#ed821e',0,3.7,7.2,4.3,0.57)
  disc(side,how,'Glint','#ffcc54',0,5.5,4.4,2.15,0.72)


def pupil(side,how):
  disc(side,how,'Pupil','#301614',-0.55,-1.2,3.4,5.0,0.9)
  disc(side,how,'Window','#fffceb',side*2.9,-1.65,1.82,1.66,1.06)
  disc(side,how,'Spark','#fff4ba',-side*3.2,4.86,0.85,1.35,1.02)


def upper_line(x, how):
  lift, drop = rail([(13.5,2.8,3.1), (17,-0.8,1.4), (28,-2.8,0.72),
                     (42,-4,0.76), (49,-4.9,1), (55,-4.4,2.7),
                     (59,-5.5,-1), (63,-8.5,-8.4)], x)
  y, _ = lid(x,how)
  return y+lift, y+drop


def liner(side,how):
  draw = lambda x,y: vault(x,y) + 1.32
  bounds = 13.5, 63, lambda x: upper_line(x,how)
  stroke('02E Lid','Windswept',side,bounds,swatch('Kohl','#301416'),draw,cols=42)
  def lower(x):
    y = lid(x,how)[1]
    pen, = rail([(19,0.05),(32,0.62),(44,1.05),(50,1.8),(55.4,2.6)],x)
    return y - pen*.58, y + pen*.42
  stroke('02E Lid','Waterline',side,(19,55.4,lower),swatch('Cinnamon','#733329'),draw)


def lash(side, how):
  ink = swatch('Kohl','#301416')
  crease = swatch('Lid.fold','#9a492e', '#813626')
  def pen(x,y):
    return vault(x,y) + 1.26
  def tail(start, end, a, b, angle, ref, mat, name):
    def cut(x):
      u = (x-start)/(end-start)
      y = ref(x) + angle*u*u
      return y + a*(1-u), y + b*(1-u)
    stroke('02F Lash',name,side,(start,end,cut),mat,pen,cols=12,rows=1)
  top = lambda x: upper_line(x,how)[0]
  base = lambda x: lid(x,how)[1]
  tail(39,52,-0.2,3.4,-4,top,ink,'Lift')
  tail(53,61,1.8,5.7,6.4,top,ink,'Wisp')
  tail(47,52,-0.3,1.1,7.0,base,crease,'Little')
  tail(50,55,-0.45,1.2,7.8,base,crease,'Flick')
  def socket(x):
    delta, w = rail([(18,4,0.08),(26,5,1.45),(35,4.5,1.1),(50,2.6,.05)], x)
    y = top(x)-delta
    return y-w*.5,y+w*.5
  stroke('02F Lash','Lid.fold',side,(18,50,socket),crease,pen,rows=1)


def brow(side, how):
  def arch(x):
    a,b = rail([(10.5,151,151.3),(15.1,145.7,152.9),(28,140,145.3),
                (41,133.1,136.3),(50,130.4,132.5),(59,131.7,131.8)],x)
    shift = (0.7-x/60) * 4.2*how.narrow
    if how.grit:
      shift -= (24.3*exp(-((x-9)/21)**2) - 2.8)*how.alert
    else:
      shift -= (2.4 + 15*exp(-((x-14)/24)**2))*how.alert
    shift += (5 - 23*exp(-((x-19)/22)**2))*how.joy
    return a+shift,b+shift
  pigment = swatch('Sienna','#823322', '#592018')
  row = stroke('02G Brow','Taper',side,(10.5,59,arch),swatch('Espresso','#461d1a'),
               lambda x,y: 1.65,rows=5)
  row.data.materials.append(pigment)
  for p in row.data.polygons:
    i,j = divmod(p.index,28)
    if 1 <= i < 4 and 1 <= j < 22:
      p.material_index = 1
