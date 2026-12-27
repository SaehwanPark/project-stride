"""Competition pattern, cut in bind space before fitting to the athlete."""

from trackkit import Kit


def cut(_x, y, _z):
  return 139.32 - y


uniform = Kit(
  __file__, "ffdfc0", cut, 66.67, 16.3, (78.16, None, None), (78.16, None, None), 0.29, 0.92
)


def jacket(coat):
  # The short, round wings kick back below the mint sleeves.
  for d in (-1, 1):
    coat.fold(
      d,
      [(131.67, 5.71, 7.21), (128.13, 7.08, 13.04), (124.13, 9.16, 13.43), (115.23, 9.8, 11.2)],
      ("bfffe7", "055849", "bcff38"),
      loft=0.84,
    )
    coat.vent(
      d,
      (4.28, 10.42, 106.48, 105.45),
      [
        (6.89, 8.18, 9.3),
        (10.8, 11.52, 11.9),
        (14.53, 12.07, 12.25),
        (17.12, 9.6, 11.52),
        (15.88, 4.1, 10.87),
      ],
      ("a8f432", "0b4936", "dbfff2", "24bb9b"),
      1.33,
      0.74,
    )
    coat.clasp(d * 9.8, 127.14, 1.66, ("08352f", "0b7264", "effff2", "8ef535", "047d69"), 16, 1.43)
