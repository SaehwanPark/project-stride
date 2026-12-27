"""A low, oblique brow ridge, amber ring and tight mouth corners."""

from pathlib import Path

from face import shape
from features import Features
from model import smooth
from portraiture import line, sculpt


def model(x, y, z):
  u = abs(x)
  front = smooth(-3, 6, z)
  temple = smooth(16, 9, u)
  jaw = smooth(148, 139, y)
  nose = shape(u / 0.94, (y - 145.74) / 1.25)
  iris = smooth(145.6, 148.1, y) * smooth(155.1, 151.43, y) * front * temple
  lip = shape(x / 3.28, (y - 142.82) / 1.7) * front
  return (
    x * (1 - 0.115 * jaw + 0.042 * iris + 0.076 * lip),
    y
    + iris * ((u - 3.4) * 0.128 - 0.13 * (y - 149.25))
    - 0.49 * jaw
    + 0.278 * nose * front
    + lip * (0.11 - 0.08 * u),
    z + (0.446 * nose - 0.171 * iris + 0.41 * jaw - 0.127 * lip) * front,
  )


def marks(p, d):
  def stroke(path, c):
    line(p, d, path, c)

  stroke(
    [
      (5.59, 150.77, 0.032),
      (6.86, 150.25, 0.443),
      (7.49, 150.22, 0.51),
      (8.21, 150.45, 0.205),
      (8.95, 150.77, 0.009),
    ],
    "1a1024",
  )
  stroke([(6.2, 150.43, 0.168), (7.12, 150.82, 0.143), (7.57, 151.33, 0.01)], "1a1024")
  stroke([(7.01, 149.66, 0.31), (7.72, 149.5, 0.202), (8.22, 149.71, 0.017)], "1a1024")
  stroke([(1.6, 151.33, 0.016), (3.1, 151.81, 0.094), (5.34, 151.93, 0.017)], "b46852")
  stroke(
    [
      (1.49, 151.59, 0.23),
      (2.76, 152.26, 0.375),
      (4.93, 153.18, 0.365),
      (6.27, 153.51, 0.225),
      (7.83, 153.52, 0.02),
    ],
    "21132a",
  )
  line(
    p, d, [(3.48, 147.6, 0.01), (4.65, 147.49, 0.082), (6.0, 147.85, 0.013)], "b95843", lower=True
  )
  stroke([(4.61, 146.45, 0.009), (5.38, 146.39, 0.09), (6.07, 146.55, 0.013)], "ffb991")
  if d == 1:
    stroke([(-0.41, 146.05, 0.02), (-0.21, 146.19, 0.09), (0.19, 146.33, 0.011)], "fff2bc")
    stroke([(-0.01, 145.38, 0.012), (0.29, 145.32, 0.11), (0.67, 145.47, 0.008)], "ad5242")
    stroke([(-1.15, 142.23, 0.01), (-0.6, 142.18, 0.124), (0.07, 142.12, 0.04)], "ffa994")


def tension(head, pen):
  for v in head.shapes["Inhale"].values():
    v.x *= 0.31
    v.y *= 0.71
  for v in pen.shapes["Set"].values():
    v *= 0.52


def paint(arm, frame):
  features = Features(
    spacing=-0.085,
    tip=-0.59,
    arch=0.085,
    bowl=0.058,
    cheek=0.21,
    jaw=-0.025,
    chin=0.29,
    bridge=-0.44,
  )
  fitted = features.fit(model)
  cx, cy, _ = fitted(4.11, 149.14, 11)
  sculpt(
    arm,
    frame,
    fitted,
    marks,
    Path(__file__).with_name("iris.png"),
    "ffe2c9",
    (cx, cy),
    {"lip": "813d35", "line": "250f1e", "rim": "953f35", "inside": "501420"},
    tension,
  )
