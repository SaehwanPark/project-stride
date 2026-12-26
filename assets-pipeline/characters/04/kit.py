"""Competition pattern, cut in bind space before fitting to the athlete."""

from trackkit import Kit


def cut(x, y, _z):
  return 134.19 + 0.192 * abs(x) - y


uniform = Kit(
  __file__,
  "fff8ff",
  cut,
  66.67,
  16.3,
  (118.23, (80.62, 86.5), "trim"),
  (118.23, (80.62, 86.5), "trim"),
  0.23,
  1.66,
)
