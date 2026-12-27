"""Competition pattern, cut in bind space before fitting to the athlete."""

from trackkit import Kit, scoop


def cut(x, y, z):
  return scoop(x, y, z, 9.84, 128.93, 131.53)


uniform = Kit(
  __file__, "bc7a60", cut, 60.41, 12.56, (None, (78.16, 92.57), None), (None, (78.16, 92.57), None), 0.16
)
