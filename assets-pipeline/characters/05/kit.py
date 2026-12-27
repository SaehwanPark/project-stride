"""Competition pattern, cut in bind space before fitting to the athlete."""

from trackkit import Kit, scoop


def cut(x, y, z):
  return scoop(x, y, z, 9.84, 128.93, 131.53)


uniform = Kit(
  __file__,
  "bc7a60",
  cut,
  60.41,
  12.56,
  (None, (78.16, 92.57), None),
  (None, (78.16, 92.57), None),
  0.16,
)


def jacket(coat):
  # Wide vents overlap like two fans. The shorter one flares first.
  for d in (-1, 1):
    coat.fold(
      d,
      [
        (131.46, 6.35, 9.67),
        (128, 7.85, 10.58),
        (122.25, 9.25, 11.7),
        (113.33, 7.47, 10.7),
        (110.19, 2.36, 10.1),
        (108, 1.17, 1.99),
      ],
      ("ffb020", "2c1b2b", "fff0a5"),
      loft=1.18,
    )
    coat.vent(
      d,
      (0.21, 10.57, 108.42, 107.33),
      [
        (0.94, 13.1, 11.65),
        (5.97, 16.7, 14.33),
        (11.42, 17.56, 15.7),
        (15.21, 15.71, 16.21),
        (16.82, 11.6, 13.58),
      ],
      ("251622", "19111e", "f47f11", "ffc210"),
      2.75,
      0.93,
    )
    coat.vent(
      d,
      (0.24, 10.45, 110.45, 109.66),
      [(1.2, 6.9, 12.9), (6.37, 9.1, 15.67), (13.78, 8.86, 16.18), (16.4, 7.15, 14.8)],
      ("ffc027", "3d1623", "fff5b1", "ef7625"),
      2.76,
      0.93,
    )
  coat.clasp(9.21, 126.65, 1.24, ("24121d", "251326", "ffe78f", "492218", "fff0c7"), 8, 1.42)
