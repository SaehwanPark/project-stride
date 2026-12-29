"""Short exposed ear. Outer rim, concha and lower lobe share one surface."""
from math import cos, pi, sin
from atelier import FACE, grid, portrait, shell, swatch
from skull import skin

# radial distance, forward rise of the sculpt, in portrait units
HELIX = [(0.03, 6), (0.22, 7), (0.39, 8), (0.49, 11), (0.61, 9.7),
         (0.69, 10), (0.79, 13), (0.87, 14), (0.94, 13), (1, 8),
         (0.98, 3), (0.86, -1.2), (0.57, -4), (0.13, -5)]


def ear_point(r, d, a, side):
  high, across = cos(a), sin(a)
  sweep = (16.7+4*high)*across + 4.1*high
  q = sweep*r
  y = 162 - (26.5 + 0.5*across) * r*high
  lobe = max(0, (-high*r - 0.35)/0.65)
  d += lobe * (10 - d) + 2.4*lobe
  x = 62.8 + q*0.54 + d*0.84 - lobe*2.3 + 6.2*max(0, 1-r**1.7)
  ahead = 5 - q*0.84 + d*0.54
  return portrait(side*x, y, ahead)


def pinna(side):
  rows = [[ear_point(r, d, i*pi/22, side) for i in range(44)] for r,d in HELIX]
  tag = 'L' if side > 0 else 'R'
  ear = grid('02B Auricle', 'Helix.'+tag, rows, skin(), wrap=True,close=True,
             reverse=side > 0)
  for mat in [swatch('Cavity', '#ad513a', '#83372b'),
              swatch('Helix', '#ee945d', '#b55637'),
              swatch('Ear.rim', '#ffc68e', '#c7714e'),
              swatch('Ear.fold', '#92382b', '#82332b')]:
    ear.data.materials.append(mat)
  for poly in ear.data.polygons:
    i, j = divmod(poly.index, 44)
    if (i == 4 and j <= 12) or (i == 3 and 29 <= j < 40):
      poly.material_index = 4
    elif i <= 1 and not (14 < j < 22):
      poly.material_index = 1
    elif i <= 5 and not (14 < j < 24):
      poly.material_index = 2
    elif i == 6 and j <= 11:
      poly.material_index = 3
  shell(ear, FACE*1.2, '#67212a')
