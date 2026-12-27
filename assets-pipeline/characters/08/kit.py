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


def jacket(coat):
  # Short horizontal storm flap and a bright double-ended fastening.
  for d in (-1, 1):
    coat.fold(
      d,
      [
        (132.79, 4.26, 9.09),
        (130.81, 1.03, 13.63),
        (128.16, 1.19, 13.21),
        (126.51, 8.23, 12.62),
        (120.61, 10.3, 11.4),
      ],
      ("711442", "3b1833", "ffd0d6"),
      loft=1.3,
    )
    coat.vent(
      d,
      (0.22, 10.55, 110.6, 110.64),
      [(0.65, 11.72, 8.42), (4.81, 12.4, 8.97), (10.41, 11.24, 11.81), (15.38, 10.44, 12.3)],
      ("f53479", "491537", "fff3e4", "a0184c"),
      1.22,
      0.41,
    )
  coat.clasp(-8.6, 129.93, 1.43, ("48112e", "510e2c", "ffffe4", "fb1661", "fff2d1"), 4, 1.56)
