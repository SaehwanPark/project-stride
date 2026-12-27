"""Competition pattern, cut in bind space before fitting to the athlete."""

from trackkit import Kit, scoop


def cut(x, y, z):
  return scoop(x * 0.55, y, z, 11.5, 130.46, 131.62)


uniform = Kit(
  __file__,
  "ffeddb",
  cut,
  60.41,
  37.68,
  (113.64, (79.38, 82.7), "tip"),
  (113.64, (79.38, 82.7), "tip"),
  0.99,
)
