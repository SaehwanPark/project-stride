"""Competition pattern, cut in bind space before fitting to the athlete."""

from trackkit import Kit


def cut(_x, y, _z):
  return 139.32 - y


uniform = Kit(__file__, "ffdfc0", cut, 66.67, 16.3, (78.16, None, None), (78.16, None, None), 0.29, 0.92)
