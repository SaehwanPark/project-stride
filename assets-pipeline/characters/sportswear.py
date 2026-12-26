"""Close-fit pattern in centimetres and its atlas. Skin and print share boundary loops."""

from math import atan2, sin

from cloth import tan
from model import smooth
from tailoring import branch, relief


def pieces(x, y, z, zone):
  if zone == "Suit":
    return "front" if z > 0 else "back"
  if zone == "Lycra" or (zone == "Skin" and 66.69 < y < 74.12 and abs(x) < 16.56):
    return "quad" if z > -0.62 else "ham"
  if zone == "Skin" and 80.63 < y < 86.51 and abs(x) > 17.83:
    return "wrist"
  if y < 16.31:
    return "sock"


def print_at(piece, x, y, z):
  # 1600 x 768. Aligned front, back, then thigh, sock, cuff from top to bottom.
  if piece in ("front", "back"):
    return ((270 + 12.8 * x if piece == "front" else 810 - 12.8 * x) / 1600, (138 - y) * 12.4 / 768)
  if piece == "wrist":
    angle = atan2(z, abs(x) - 21.32)
    v = 606 + (86.5 - y) * 19
  elif piece == "sock":
    angle = atan2(z, abs(x) - 8.47)
    v = 411 + (16.3 - y) * 15
  else:
    angle = branch(z + 0.62, abs(x) - 8.4, 1 if piece == "quad" else -1)
    v = 20 + 12.7 * (94.11 - y)
  return (1340 + 77 * angle) / 1600, v / 768


def bind_edges(body, marks, tone, cord):
  tan(body, tone)
  relief(body)
  adj = [set() for _ in body.points]
  for face, name in zip(body.faces, marks):
    for i in face:
      adj[i].add(name)
  for p, parts in zip(body.points, adj):
    d = 1 if p.x > 0 else -1
    if "wrist" in parts:
      p.x += (p.x - 21.3 * d) * 0.152
      p.z += 0.147 * p.z
    if "sock" in parts:
      p.x += (p.x - 8.47 * d) * 0.069
      p.z += 0.073 * p.z
    if {"front", "back"} & parts:
      waist = smooth(112, 101, p.y) * smooth(94, 99, p.y)
      tension = sin(1.79 * p.y + 0.47 * p.x)
      p.z += p.z * 0.016 * tension * waist
      if None in parts:
        p.z += cord * p.z * 0.051
        p.x += 0.063 * d * cord
    if None in parts and {"quad", "ham"} & parts:
      p.x += 0.027 * (p.x - 8.35 * d)
      p.z += 0.023 * p.z
