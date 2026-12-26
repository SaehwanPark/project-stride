"""Pattern pieces on the athlete's moving skin. Coordinates in the unscaled block."""

from dataclasses import dataclass
from math import sin
from pathlib import Path
from typing import Callable

from tailoring import branch

from model import mix, smooth
from sportswear import bind_edges


def scoop(x, y, z, reach, front, back, top=136.2):
  u = abs(x)
  width = reach + 8 * smooth(130, 111.3, y)
  line = mix(back, front, smooth(-3.7, 3.7, z)) + 0.168 * u * u
  return min(width - u, line - y, top - y)


@dataclass(frozen=True)
class Kit:
  source: str
  dye: str
  outline: Callable
  shorts: float
  socks: float
  # Each arm has optional cuff, sleeve and palm regions. Positive x is left.
  left: tuple
  right: tuple
  ease: float = 0
  collar: float = 0

  def label(self, body):
    for i, face in enumerate(body.faces):
      if body.zones.get(i) == "Skin" and any(
        name.startswith(("Hand", "Forearm", "Arm")) for v in face for name in body.weights[v]
      ):
        body.zones[i] = "Arm"

  @property
  def texture(self):
    return Path(self.source).with_name("jersey.png")

  def panel(self, x, y, z, zone):
    sleeve, cuff, glove = self.left if x >= 0 else self.right
    u = abs(x)
    # The arms and waist overlap in y. Keep their labels until after the cut.
    if zone in ("Sleeve", "Trim", "Arm", "Fingers"):
      if zone == "Fingers":
        if glove == "full":
          return "palm"
        return
      if y >= 122.11:
        if sleeve is not None:
          return "front" if z >= 0 else "back"
        return
      if (sleeve is not None and y > sleeve) or (cuff and cuff[0] < y < cuff[1]) or (glove and y < 81):
        return "upper" if z > 0 else "lower"
      return
    if zone == "Suit":
      return "front" if z > 0 else "back"
    if zone == "Lycra" or (self.shorts < y < 74.12 and u < 16.55):
      return "quad" if z > -0.62 else "ham"
    if y < self.socks:
      return "shin" if z > -1.25 else "calf"

  def print_at(self, piece, x, y, z):
    # 2048 x 1024. Index the seams using the polygon side, never the vertex side.
    if piece in ("front", "back"):
      u = 320 + 13 * x if piece == "front" else 960 - 13 * x
      v = (140.1 - y) * 13.2
    elif piece in ("quad", "ham"):
      u = 1664 + 116 * branch(z + 0.62, abs(x) - 8.38, 1 if piece == "quad" else -1)
      v = (95.4 - y) * 12.8
    elif piece in ("shin", "calf"):
      angle = branch(z + 1.25, abs(x) - 8.51, 1 if piece == "shin" else -1)
      u = (1472 if x > 0 else 1856) + 57 * angle
      v = 514 + (42 - y) * 12.6
    else:
      centre = 19.23 + 2.28 * smooth(103, 80, y) - 1.21 * smooth(104, 118, y)
      angle = branch(z, abs(x) - centre, 1 if piece == "upper" else -1)
      u = (320 if x > 0 else 960) + 94 * angle
      v = 646 + (136 - y) * 5.3
    return u / 2048, v / 1024

  def stitch(self, body, marks):
    bind_edges(body, marks, self.dye, 0.58)
    adj = [set() for _ in body.points]
    for face, part in zip(body.faces, marks):
      for i in face:
        adj[i].add(part)
    for p, parts in zip(body.points, adj):
      d = 1 if p.x > 0 else -1
      if {"quad", "ham"} & parts:
        # Add volume only on the outside and away from the knee fold.
        loose = smooth(75, 81, p.y) * smooth(90, 81, p.y) * smooth(5.2, 13.4, abs(p.x))
        t = self.ease * loose * (1 + 0.21 * sin(3.3 * p.z + 0.36 * p.x))
        p.x += d * t
        p.z += 0.101 * p.z * t
      if {"shin", "calf"} & parts:
        band = smooth(3.6, 0, abs(p.y - self.socks))
        p.x += (p.x - 8.47 * d) * (0.024 + 0.044 * band)
        p.z += p.z * (0.022 + 0.041 * band)
      if {"upper", "lower", "palm"} & parts:
        gap = 0.054 if None in parts else 0.017
        p.x += (p.x - 20.3 * d) * gap
        p.z += gap * p.z
      if {"front", "back"} & parts:
        # Roll the edge of the collar away from the throat.
        falls = self.collar * smooth(123, 131, p.y) * smooth(139.1, 134, p.y)
        p.z += p.z * 0.082 * falls
        p.y += 0.31 * falls
        p.x += d * 0.35 * falls
