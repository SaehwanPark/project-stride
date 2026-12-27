"""Iseol's relaxed shoulder line and high calf under the knee band."""

from fit import Frame
from model import smooth

frame = Frame(
  knee=49.14,
  hip=90,
  shoulder=131,
  neck=142,
  reach=-0.86,
  elbow=103.15,
  wrist=79.7,
  slope=1.84,
  setback=0.81,
  ribs=-0.042,
  pelvis=0.034,
)


def tailor(x, y, z, arm):
  d = 1 if x > 0 else -1
  if arm:
    width = 0.062 * smooth(11.5, 0, abs(y - 113.3)) + 0.039 * smooth(10, 0, abs(y - 93))
    return (19.32 * d - x) * width, 0, -z * width
  outer = smooth(7, 13, abs(x))
  push = smooth(13.4, 0, abs(y - 66.2))
  calf = smooth(9.4, 0, abs(y - 31.7))
  return d * outer * (0.22 * push - 0.25 * calf), 0, 0.22 * push * smooth(0, 6, z)
