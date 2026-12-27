"""Narrow straps inside the shoulder arc. Flow around the blade, broad at the ribs."""

from math import sin
from pathlib import Path

from model import mix, smooth
from sportswear import bind_edges, pieces, print_at  # noqa: F401

texture = Path(__file__).with_name("jersey.png")
panel = pieces


def outline(x, y, z):
  u = abs(x)
  face = smooth(-3.7, 3.7, z)
  width = mix(8.82, 9.62, face) + 7.8 * smooth(130.7, 112.7, y)
  opening = mix(129.51 + 0.149 * u * u, 127.94 + 0.164 * u * u, face)
  return min(width - u, opening - y, 136.2 - y)


def stitch(body, marks):
  bind_edges(body, marks, "ffddc2", 0)
  for p in body.points:
    if p.y < 112 or abs(p.x) > 14.44:
      continue
    s = smooth(0.88, 0, abs(outline(*p))) * smooth(132.14, 127, p.y)
    p.z += p.z * 0.036 * s
    p.y += 0.08 * s
    tension = smooth(114, 118, p.y) * smooth(124, 121, p.y)
    p.z += 0.013 * sin(p.y * 2.71) * p.z * tension


def jacket(coat):
  # Turn the narrow shoulder tape into a copper-edged, upturned wedge.
  for d in (-1, 1):
    coat.fold(
      d,
      [
        (131.46, 6.11, 7.65),
        (128.9, 5.98, 9.34),
        (125.18, 7.55, 10.3),
        (119.6, 8.2, 11.27),
        (114.64, 9.71, 10.34),
      ],
      ("fae3b9", "5f1529", "f49c2d"),
      loft=0.68,
    )
    coat.vent(
      d,
      (4.16, 10.61, 106.4, 104),
      [
        (8.7, 10.2, 14.1),
        (11.9, 12.8, 13.8),
        (15.52, 8.6, 13.81),
        (17.91, 5.86, 13.94),
        (14.9, 3.95, 9.82),
      ],
      ("f22833", "5d122b", "ffa427", "fff4d2"),
      1.2,
      0.71,
    )
    coat.fold(
      d,
      [(112.07, 3.5, 4.3), (109.4, 3.66, 9.23), (106.72, 6.42, 10.63), (104.48, 9.51, 10.9)],
      ("ffdfab", "6b0b27", "fb5242"),
      -1,
    )
  coat.clasp(8.12, 126.48, 1.17, ("690d31", "ac0821", "fff3c8", "f0a633", "ffe69b"), 4, 1.1)
