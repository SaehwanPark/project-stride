"""Cropped temples. The cap sits inside the locks above the parietal ridge."""

from math import cos, sin

from locks import comb, slide, stream
from model import Surface, smooth, tint


def base(arm, frame):
  comb(
    arm,
    frame,
    [(0, 155, -11), (1, 154, -13), (2, 152, -15), (2, 151, -18), (3, 151, -21)],
    [(10.72, 155, 1), (11.3, 155, -14)],
  )
  cap = Surface("Fringe")
  cap.loft(
    [
      (145.52, 0, -10.14, 4.1, 1.3),
      (146.91, 0, -8.94, 8, 4.01),
      (148.86, 0, -5.92, 10.38, 8.82),
      (151, 0, -4, 11.35, 10.8),
      (154.3, 0, -2.21, 11.63, 12.51),
      (158, 0, -1.72, 11.36, 12.45),
      (161.91, 0, -1.38, 10.39, 11.94),
      (164.54, 0, -1.21, 8.53, 9.42),
      (166.52, 0.17, -0.91, 5, 6.33),
      (167.19, 0.21, -1.31, 0.73, 1.79),
    ],
    lambda p, a, r: tint("831c1d", 0.64 + 0.13 * cos(28 * a + p.y * 0.31) + 0.086 * sin(18 * a)),
    "Head",
    112,
    3,
  )
  for d in (-1, 1):
    cap.sweep(
      [
        (d * 3.11, 164, 4.1, 1.54, 1.82),
        (d * 8.15, 160.16, 6.73, 3.62, 1.61),
        (d * 9.89, 155, 6, 2.83, 1.53),
        (d * 10.28, 150.51, 5.26, 1.56, 0.97),
        (d * 10.13, 145.27, 5.16, 0.03, 0.041),
      ],
      colour("8c201d"),
      "Head",
      (0.48 * d, 0, -1),
      6,
      16,
    )
    cap.sweep(
      [
        (d * 9.67, 157.06, 5.66, 0.68, 0.45),
        (d * 10.89, 152, 5.03, 1.05, 0.75),
        (d * 11.03, 149.56, 4.77, 0.33, 0.23),
        (d * 11.66, 147.86, 5.4, 0.04, 0.02),
      ],
      colour("a0291b"),
      "Head",
      (0.56 * d, 0, -1),
      4,
      12,
    )
  for i in range(-3, 4):
    x = i * 2.29
    cap.sweep(
      [
        (x * 1.08, 153, -10.21, 2.43, 1.31),
        (x, 148.12, -12.52, 2.36, 1.31),
        (x - 0.43, 146.16, -12.06, 1.52, 0.84),
        (x - 1.47, 143.56 + sin(i) * 1.21, -10.71, 0.028, 0.017),
      ],
      colour("6c1417"),
      stream(0.38, 0.98),
      (1, 0, 0.05 * x),
      5,
      12,
    )
  return cap


def colour(col):
  def tone(t, a, p):
    return ruby(col, p.y, p.x, sin(3 * a - 0.61 * t), cos(a), sin(7 * a + 0.81))

  return tone


def ruby(col, y, x, groove, u, strand):
  margin = 1 - 0.57 * smooth(0.76, 1, abs(u))
  light = 0.78 + 0.21 * groove + 0.071 * strand
  ridge = abs(y - 159.6 + 0.3 * cos(1.48 * x) + 0.38 * strand)
  glow = smooth(1.39, 0.26, ridge) * smooth(-0.7, 0.63, groove)
  rgb = tint(col, margin * light * (0.62 + 0.45 * smooth(146, 161, y)))
  return tuple(min(1, g + h * glow) for g, h in zip(rgb, (0.385, 0.146, 0.049)))


def complete(cap, arm, frame):
  trim = Surface("Sunray")
  slide(
    cap,
    trim,
    [(0.95, 154.31, 0.024), (0.07, 155.76, 0.59), (-1.51, 157.6, 0.68), (-4.32, 160.15, 0.012)],
    (-0.55, 0, 1),
    "241731",
    "f4b554",
  )
  slide(
    cap,
    trim,
    [(1.34, 156.21, 0.024), (-0.17, 156.91, 0.47), (-2.61, 157.91, 0.018)],
    (-0.55, 0, 1),
    "28203b",
    "ffd789",
  )
  for p in (cap, trim):
    frame.raise_head(p)
    p.build(arm)
