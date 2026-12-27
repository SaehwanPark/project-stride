"""Compact trunk, wide outside quadriceps and high lateral soleus."""

from fit import Frame
from model import smooth

frame = Frame(
  knee=46.12,
  hip=86.55,
  shoulder=124.65,
  neck=135.8,
  reach=-0.93,
  elbow=99.8,
  wrist=76.91,
  slope=1.06,
  setback=1.24,
  ribs=-0.023,
  pelvis=0.016,
)


def tailor(x, y, z, arm):
  side = 1 if x > 0 else -1
  w = abs(x)

  def lobe(c, r):
    return smooth(r, 0, abs(y - c))

  if arm and y < 121:
    bunch = lobe(113, 9) * 0.071 + lobe(95, 10) * 0.028
    return (x - 19.3 * side) * bunch, 0, z * bunch
  if y < 94.11:
    outside = (w - 8.3) * side
    outer = smooth(6, 11, w)
    peak = lobe(62, 16)
    wide = lobe(31.4, 13) * 0.104 + peak * outer * 0.107
    deep = (lobe(46, 16) * 0.096 + lobe(35, 13) * 0.168) * smooth(0.5, -4, z)
    quads = smooth(-1, 7, z) * (lobe(57, 12) * 0.41 - lobe(76, 14) * 0.52)
    return outside * wide, 0, -z * deep + quads
  support = lobe(113, 19)
  shoulder = lobe(128, 9) * smooth(9, 16, w)
  return -x * 0.03 * support + 0.12 * side * shoulder, 0, -z * (0.093 * support + 0.022 * shoulder)
