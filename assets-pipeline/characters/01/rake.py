"""Hand-cut broad sections, turning towards a narrow, curved tip."""

from math import cos, pi, sin

from hair_bind import TIE, bind
from model import smooth, tint

LONG = bind(["Head", "Tail0", "Tail1", "Tail2", "Tail3"])
SHORT = bind(["Head", "Tail0", "Lock0", "Lock1", "Lock2"])
EDGE = bind(["Head", "Tail0", "Fly0", "Fly1"])


def fall(hair, chain, knots, twist=0.54, phase=0.23, ink="333e6b"):
  def flat(t):
    turn = twist * sin(pi * t) + phase + 0.22 * t
    return (cos(turn), sin(turn), 0.08)

  def sheen(t, a, p):
    across = cos(a)
    band = smooth(0.82, 0.16, abs(across - 0.18))
    line = smooth(0.2, 0.07, abs(across + 0.46))
    gain = 0.56 + 0.5 * band + 0.29 * line + 0.31 * t + 0.09 * sin(3 * a + 5 * t)
    colour = tint(ink, gain)
    rim = 0.025 * line * sin(t * pi) + 0.023 * band * smooth(0.29, 0.19, abs(t - 0.42))
    return tuple(c + k * rim for c, k in zip(colour, (0.81, 1, 1.54)))

  path = [
    (*TIE, min(knots[0][3], 1.22), 0.37),
    *[
      (
        x,
        y,
        z,
        w * (1 - 0.23 * smooth(29, 49, -z)),
        (0.265 - 0.1 * smooth(0, 2.4, -z - 39)) * w + 0.018,
      )
      for x, y, z, w in knots
    ],
  ]
  hair.sweep(path, sheen, chain, flat, 6, 12)
