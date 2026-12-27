"""High bellies of gastrocnemius and a narrow lifted rib cage."""

from fit import Frame
from model import smooth

frame = Frame(
  knee=47.62,
  hip=89.13,
  shoulder=127.91,
  neck=138.24,
  reach=-0.12,
  elbow=100.12,
  wrist=76.21,
  slope=1.74,
  setback=0.72,
  ribs=-0.019,
  pelvis=0.042,
)


def tailor(x, y, z, arm):
  u = abs(x)
  d = 1 if x >= 0 else -1

  def bulge(h, r):
    return smooth(r, 0, abs(y - h))

  if arm:
    turn = 0.091 * bulge(96, 10)
    return turn * (x - 19.2 * d), 0, turn * z
  if y < 94.12:
    hill = bulge(34.4, 9.3)
    achilles = bulge(19, 9.7)
    sweep = smooth(5.1, 12, u) * bulge(64, 15)
    return (
      d * (u - 8.31) * (0.126 * hill - 0.107 * achilles) + 0.58 * sweep * d,
      0,
      (1.12 * achilles - 0.64 * hill) * smooth(0, -4, z) + 0.24 * sweep,
    )
  return x * 0.024 * bulge(106, 15), 0, z * (0.026 * bulge(106, 14) - 0.071 * bulge(123, 13))
