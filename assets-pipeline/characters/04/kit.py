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


def jacket(coat):
  # Three shallow scallops on each half continue the loops at the crown.
  for d in (-1, 1):
    coat.fold(
      d,
      [
        (134.11, 3.8, 7.4),
        (132.2, 2.58, 11.75),
        (129.34, 1.38, 12.73),
        (126.7, 2.82, 8.96),
        (125.14, 4.17, 5.91),
      ],
      ("fbf3ff", "552c86", "e6b2ff"),
      loft=1.38,
    )
    coat.fold(
      d,
      [
        (132.73, 4.11, 8.15),
        (128.54, 6.6, 13.71),
        (124.14, 8.7, 12.99),
        (115.31, 8.2, 11.31),
        (110.9, 3.5, 10.2),
        (109.31, 4.9, 8.32),
      ],
      ("b395f4", "421a67", "ffffff"),
      -1,
    )
    coat.vent(
      d,
      (0.25, 10.41, 110.1, 108.48),
      [
        (1, 10.71, 9.61),
        (3.49, 14.41, 11.71),
        (6.59, 12, 11.94),
        (8.94, 15.52, 13.11),
        (11.28, 12.68, 12.67),
        (14.96, 14.21, 13.41),
        (15.27, 8.11, 10.72),
      ],
      ("fbeeff", "41205a", "ebd1ff", "8b5bcc"),
      3,
      1.13,
    )
  coat.clasp(0, 128.64, 1.68, ("442167", "7f5dbb", "ffdc76", "8155aa", "ede1ff"), 12, 1.6)
