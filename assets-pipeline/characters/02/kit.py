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
