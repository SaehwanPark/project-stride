"""Competition pattern, cut in bind space before fitting to the athlete."""

from trackkit import Kit, scoop


def cut(x, y, z):
  return scoop(x if x >= 0 else x * 0.51, y, z, 10.59, 129.97, 132.17)


uniform = Kit(
  __file__, "fff6ee", cut, 66.67, 37.68, (None, (80.62, 86.5), None), (80.62, None, None), 0.43
)
