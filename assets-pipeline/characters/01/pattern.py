"""High turned collar, asymmetric fan pleats and a short crossover."""

from math import cos, pi, sin

COUNT = 14


def hood(u):
  a = abs(u)
  return [
    (8.5 * sin(pi * u * 0.59), 136 - 0.98 * a, 3.9 - 10.4 * cos(pi * u * 0.68)),
    (13.63 * sin(pi * u * 0.68), 140.3 + 0.7 * a, 1.4 - 12.1 * cos(pi * u * 0.67)),
    (15.55 * sin(pi * u * 0.63), 138.2 - 2 * a, -2 - 12.5 * cos(pi * u * 0.72)),
    (14.8 * sin(pi * u * 0.59), 133 - 1.1 * a, -3.8 - 12 * cos(pi * u * 0.70)),
    (13.5 * sin(pi * u * 0.55), 126.5 + 4.4 * a, -4 - 7.7 * cos(pi * u * 0.72)),
  ]


def flute(k, s, t):
  a = 2 * pi * (k + s) / COUNT - 0.036 * t
  crest = 1 - 2 * abs(s - 0.5)
  flare = (1.45 * crest + 0.42 * cos(s * 4 * pi)) * t
  return (
    a,
    24.35 + flare + 3.04 * sin(a),
    17.4 + flare,
    79.7 + 2.06 * cos(a) + 2.16 * sin(a) + 0.64 * crest,
  )
