"""Competition pattern, cut in bind space before fitting to the athlete."""

from trackkit import Kit


def cut(_x, y, _z):
  return 139.15 - y


uniform = Kit(
  __file__,
  "f8c9b2",
  cut,
  66.67,
  37.68,
  (113.64, (80.62, 82.7), "full"),
  (113.64, (80.62, 82.7), "full"),
  0.04,
  0.86,
)
