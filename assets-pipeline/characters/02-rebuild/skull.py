"""Aoi's cranium, orbital plane and continuous nose / maxilla / jaw."""
from math import cos, exp, pi, sin, sqrt

from atelier import FACE, grid, portrait, rail, shell, swatch

# y, half breadth, midline in front of tragus, at side, rear
SECTIONS = [
  (22, 0.8, 12, 10, 8), (24, 19, 34, 9, -14),
  (34, 43, 60, 7, -49), (53, 63, 83, 6, -72),
  (79, 74, 99, 5, -88), (107, 76, 106, 5, -93),
  (130, 74, 107, 7, -89), (143, 72, 106, 10, -84),
  (155, 70, 105, 13, -77), (166, 69, 105.5, 18, -70),
  (180, 66, 106, 24, -55), (192, 61, 104.4, 30, -37),
  (198, 58, 103.1, 34, -23), (204, 54, 101.6, 38, -6),
  (209, 50, 100.2, 42, 4), (215, 44, 98.5, 47, 17),
  (220, 38, 97, 52, 25), (229, 26, 94, 64, 40), (238, 13, 91, 78, 63),
  (242, 6, 90, 83, 77), (243, 0.7, 86, 85, 84),
]
RIDGE = [
  (138, 0, 12), (154, 3, 11), (163, 5.4, 9),
  (177, 11, 8.5), (185, 16.5, 8.2), (188, 16, 8.1),
  (192, 11, 8.0), (196, 4.1, 6.7), (201, 0, 5),
]


def relief(x, y):
  high, span = rail(RIDGE, y)
  orbit = exp(-((abs(x)-34)/19)**2 - ((y-156)/12.5)**2)
  mouth, = rail([(196, 0), (206, 3.5), (210, 4.4), (212, 3.5), (215, 4.8),
                 (221, 0.4), (226, -0.7), (232, 0)], y)
  return high * exp(-(x/span)**2) - 0.45*orbit + mouth*exp(-(x/11.5)**2)


def surface(x, y):
  width, fore, side, _ = rail(SECTIONS, y)
  c = sqrt(max(0, 1 - (x/width)**2))
  return side + (fore-side)*c**0.68 + relief(x, y)


def section(y):
  width, _, side, back = rail(SECTIONS, y)
  row = []
  for i in range(112):
    t = (i-56)*pi/56
    x, c = width*sin(t), cos(t)
    z = surface(x, y) if c >= 0 else side + (side-back)*c
    row.append(portrait(x, y, z))
  return row


def skin():
  return swatch('Apricot', '#ffb880', '#c7714e')


def light_mask(head):
  """Reserve the mid-face for drawn detail. Let light describe the outer plane."""
  mesh = head.data
  head.data.materials[0]['portrait'] = True
  mask = mesh.color_attributes.new(name='FaceLight', type='FLOAT_COLOR', domain='POINT')
  for p in mesh.vertices:
    x = abs(p.co.x/FACE)
    ahead = -p.co.y/FACE
    # The floor is carried with the face, not the camera or a screen mask.
    u = max(0, min(1, (ahead - 16) / 68))
    temple = max(0, min(1, (x-46) / 25))
    floor = 0.19 + 0.81 * u*u*(3-2*u) * (1-0.37*temple*temple)
    mask.data[p.index].color = (floor, floor, floor, 1)
  mesh.color_attributes.active_color = mask


def sculpt():
  levels = [22, 23, 24, 26, 30, 34, 39, 45, 52, 60, 70, 80, 90, 100, 110, 120, 127,
            134, 139, 143, 147, 150, 153, 156, 159, 162, 166, 170, 174, 177, 180, 183,
            185, 186, 188, 190, 192, 194, 196, 198, 200, 202, 204, 206, 208, 210, 212,
            214, 215, 217, 219, 221, 224, 227, 230, 233, 236, 238, 240, 241, 242, 243]
  head = grid('02A Cranial','Scarlet.face',[section(y) for y in levels],swatch('Scarlet.mask','#ffb77f','#ce724d'),
              wrap=True,close=True)
  light_mask(head)
  shell(head, FACE * 1.35, '#692529')
