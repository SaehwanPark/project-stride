"""Front and back panels fork from the inseam and merge at the underarm."""

from math import cos, exp, pi, sin, sqrt

from mathutils import Vector
from model import mix, smooth, weights
from digits import fingers
from rig import SIDES
from tailoring import Body, skin
from tissue import correct


class Panels:
  def __init__(self):
    self.skin = Body()
    self.index = {}

  def point(self, coord, group):
    key = tuple(round(c, 4) for c in coord)
    if key not in self.index:
      self.index[key] = self.skin.vertex(coord, skin(Vector(coord)), group)
    return self.index[key]

  def join(self, a, b, c, sign):
    self.skin.seam(a, b, c, flip=sign < 0, loop=False)


def shin(panel, d, s, side):
  last = None
  for h, w, z, r, x, zone in [
    (6.21, 3.38, 0.07, 4.14, 8.3, "Grip"),
    (9.53, 2.98, 0.11, 3.76, 8.34, "Grip"),
    (12.56, 2.92, -0.11, 3.48, 8.4, "Grip"),
    (16.3, 3.31, -0.3, 3.99, 8.51, "Grip"),
    (21.13, 4.2, -0.68, 4.91, 8.57, "Grip"),
    (24.81, 4.86, -1.18, 5.91, 8.66, "Grip"),
    (29.65, 5.49, -1.61, 6.69, 8.65, "Grip"),
    (32, 5.74, -1.66, 6.83, 8.61, "Grip"),
    (32.72, 5.8, -1.66, 6.87, 8.54, "Tape"),
    (33.56, 5.8, -1.62, 6.84, 8.47, "Grip"),
    (34.48, 5.88, -1.56, 6.84, 8.43, "Tape"),
    (34.79, 5.63, -1.54, 6.66, 8.38, "Grip"),
    (37.68, 5.42, -1.22, 6.2, 8.2, "Skin"),
    (41.44, 4.84, -0.77, 5.57, 8.09, "Skin"),
    (44.02, 4.55, -0.29, 5.02, 8.12, "Skin"),
    (46.21, 4.51, 0.21, 5.25, 8.17, "Skin"),
    (46.94, 4.63, 0.22, 5.32, 8.2, "Skin"),
    (47.54, 4.73, 0.23, 5.48, 8.23, "Skin"),
    (48.66, 4.84, 0.29, 5.57, 8.25, "Skin"),
    (49.48, 4.87, 0.32, 5.68, 8.24, "Skin"),
    (50.32, 4.91, 0.33, 5.82, 8.24, "Skin"),
    (52.6, 5.31, 0.48, 6.22, 8.17, "Skin"),
    (55.27, 5.53, 0.64, 6.77, 8.13, "Skin"),
    (60.4, 6.28, 0.69, 7.68, 8.21, "Skin"),
    (66.66, 7.12, 0.42, 8.76, 8.35, "Skin"),
    (71.37, 7.72, 0.18, 9.61, 8.44, "Skin"),
    (74.07, 7.83, 0.06, 9.68, 8.41, "Skin"),
    (74.23, 8.05, 0.03, 9.89, 8.39, "Lycra"),
    (75.04, 8.05, 0, 9.98, 8.38, "Lycra"),
    (77.9, 8.11, -0.39, 10.2, 8.4, "Lycra"),
    (80.56, 8.22, -0.54, 10.4, 8.22, "Lycra"),
  ]:
    row = []
    for i in range(17):
      a = i * pi / 16
      arch = exp(-(((h - 48.5) / 5.1) ** 2))
      y = h + (0.72 * s + 0.33 * cos(a)) * sin(a) * arch
      depth = z + s * r * sin(a)
      at = (d * (x - w * cos(a)), y, depth)
      if h < 55:
        q = weights("Shin" + side, "Thigh" + side, smooth(46, 51, h))
      else:
        q = weights("Thigh" + side, "Pelvis", smooth(74, 81, h) * smooth(4.8, 0.1, abs(at[0])))
      row.append(panel.point(at, q))
    panel.join(last, row, zone, d * s)
    last = row
  return last


def breast(panel, d, s, side, prev):
  for y, w, z, r, zone in [
    (81.76, 16.54, -0.62, 10.55, "Lycra"),
    (83.22, 16.75, -0.81, 11.04, "Lycra"),
    (85.31, 16.68, -0.92, 11.69, "Lycra"),
    (88.6, 16.43, -1.07, 11.88, "Lycra"),
    (91.8, 15.68, -0.94, 11.24, "Lycra"),
    (94.11, 14.97, -0.61, 10.42, "Lycra"),
    (94.39, 15.32, -0.61, 10.64, "Suit"),
    (94.94, 15.32, -0.51, 10.61, "Suit"),
    (98.31, 13.75, -0.19, 9.76, "Suit"),
    (102.32, 11.97, 0.14, 8.92, "Suit"),
    (105.16, 11.13, 0.28, 8.31, "Suit"),
    (108.2, 11.38, 0.31, 8.51, "Suit"),
    (111.36, 11.94, 0.46, 8.93, "Suit"),
    (114.24, 12.4, 0.62, 9.32, "Suit"),
    (117.67, 13.39, 0.83, 10.16, "Suit"),
    (120.0, 13.72, 0.98, 10.79, "Suit"),
    (122.12, 13.36, 0.19, 10.43, "Suit"),
  ]:
    row = []
    for j in range(17):
      a = j * pi / 32
      x = w * sin(a)
      b = smooth(80.5, 87, y)
      px = mix(w * 0.5 * (1 - cos(2 * a)), x, b)
      pz = z + s * r * mix(sin(2 * a), cos(a), b)
      pz += s * 0.94 * sin(a * 2) ** 2 * exp(-(((y - (120.6 if s > 0 else 88)) / 5.52) ** 2))
      if y < 99:
        q = weights("Pelvis", "Thigh" + side, smooth(98, 81, y) * smooth(0.06, 7, px))
      elif y < 109:
        q = weights("Pelvis", "Spine", smooth(99, 109, y))
      else:
        q = weights("Spine", "Rib", smooth(109, 118, y))
      row.append(panel.point((px * d, y, pz), q))
    panel.join(prev, row, zone, d * s)
    prev = row
  return prev


def arm(panel, d, s, side):
  prev = None
  for y, x, z, w, r, zone in [
    (72.23, 22.06, 0.24, 0.86, 3.33, "Skin"),
    (72.84, 22.01, 0.23, 1.31, 3.58, "Skin"),
    (73.77, 22.04, 0.21, 1.55, 3.78, "Skin"),
    (75.68, 21.87, 0.17, 1.89, 3.86, "Skin"),
    (78.16, 21.66, 0.23, 1.77, 3.17, "Skin"),
    (80.62, 21.63, 0.09, 1.86, 2.41, "Skin"),
    (82.7, 21.44, 0.2, 2.07, 2.58, "Skin"),
    (86.5, 21.05, 0.41, 2.68, 3.26, "Skin"),
    (92.57, 20.26, 0.53, 3.42, 3.87, "Skin"),
    (97.48, 19.76, 0.28, 3.66, 3.83, "Skin"),
    (101.29, 19.39, -0.01, 3.32, 3.46, "Skin"),
    (103.25, 19.27, -0.23, 3.18, 3.41, "Skin"),
    (104.03, 19.21, -0.32, 3.24, 3.53, "Skin"),
    (104.58, 19.18, -0.36, 3.33, 3.58, "Skin"),
    (105.41, 19.1, -0.18, 3.44, 3.66, "Skin"),
    (106.28, 19.03, 0.07, 3.51, 3.75, "Skin"),
    (108.8, 18.75, 0.21, 3.78, 4.16, "Skin"),
    (113.64, 18.2, 0.36, 4.11, 4.41, "Skin"),
    (118.23, 17.83, 0.24, 4.32, 4.78, "Skin"),
    (118.8, 17.91, 0.22, 4.58, 5.13, "Trim"),
    (120.62, 18.04, 0.21, 4.72, 5.34, "Trim"),
    (120.87, 18.12, 0.2, 4.61, 5.28, "Sleeve"),
    (122.12, 18.19, 0.19, 4.83, 5.5, "Sleeve"),
  ]:
    row = []
    for i in range(17):
      theta = i * pi / 16
      q = (
        weights("Hand" + side, "Forearm" + side, smooth(78, 83, y))
        if y < 90
        else weights("Forearm" + side, "Arm" + side, smooth(102, 107, y))
      )
      if i == 0 and y == 122.12:
        q = "Rib"
      # Run the inner crease above the tip of the elbow without a hard ring.
      fold = 0.68 * s * sin(theta) * exp(-(((y - 104.5) / 4.16) ** 2))
      u = s * sin(theta)
      end = smooth(75.6, 72.31, y)
      web = 0.61 * u * u - 0.28 * u + 0.22 * cos((u + 0.069) * 4 * pi)
      row.append(panel.point((d * (x - w * cos(theta)), y + fold + end * web, z + r * u), q))
    if prev is None:
      # Close the palm at the base of the knuckles, under the four pads.
      center = panel.point((d * 22.01, 72.11, 0.22), "Hand" + side)
      for a, b in zip(row, row[1:]):
        panel.skin.faces.append((b, a, center) if d * s > 0 else (a, b, center))
    panel.join(prev, row, zone, d * s)
    prev = row
  return prev


def shoulder(panel, d, s, side, torso, sleeve):
  prev = torso + sleeve[1:]
  for y, w, r, z, edge in [
    (123.27, 23.31, 10.71, 0.23, 13.62),
    (124.51, 23.37, 10.34, 0.19, 13.93),
    (126.23, 23.2, 9.74, 0.04, 14.24),
    (128.37, 22.85, 8.96, -0.16, 14.64),
    (130.46, 22.11, 8.53, -0.34, 14.85),
    (131.44, 21.77, 8.07, -0.41, 14.92),
    (132.48, 21.31, 7.63, -0.45, 14.93),
    (134.09, 20.57, 6.67, -0.37, 14.72),
    (135.44, 18.92, 5.83, -0.23, 14.39),
    (136.09, 17.94, 5.18, -0.17, 13.35),
  ]:
    row = []
    t = smooth(122, 131, y)
    end = smooth(131.4, 136.09, y)
    for i in range(33):
      a = i * pi / 32
      if i < 16:
        x = mix(edge * sin(a), edge * i / 16, t)
        l = r * cos(a)
      else:
        b = (i - 16) * pi / 16
        x = mix(edge + (w - edge) * (1 - cos(b)) * 0.5, edge + (w - edge) * sin(b * 0.5), t)
        l = 5.73 * sin(b)
      # Keep both panels on the same shoulder ridge as the neck rises.
      depth = mix(l, r * sqrt(max(0, 1 - (x / w) ** 2)), t)
      # Blend the shoulder toward a circular crown instead of tapering to an edge.
      upper = 4.91 * cos(min(1, i / 6) * pi * 0.5)
      depth = mix(depth, upper, 1 - sqrt(max(0, 1 - end**2)))
      x = mix(x, (w - 5) * (i - 6) / 26 + 5 if i >= 6 else 5 * sin(i * pi / 12), end)
      if y == 136.09 and i >= 6:
        depth = 0
      rise = smooth(126, 135, y)
      lift = y - rise * (0.165 * max(0, x - 4) + 0.034 * max(0, x - 13) ** 2)
      q = weights("Rib", "Clavicle" + side, smooth(4, 15, x))
      if x >= 13:
        alpha = smooth(12.97, 17.43, x) * smooth(135.7, 125, y)
        q = {k: v * (1 - alpha) for k, v in q.items()}
        q["Arm" + side] = alpha
      row.append(panel.point((x * d, lift, z + s * depth), q))
    panel.join(prev[:17], row[:17], "Suit", d * s)
    panel.join(prev[16:], row[16:], "Sleeve", d * s)
    prev = row
  prev = prev[:7]
  for h, w, r, c in [
    (136.47, 5.22, 4.99, "Suit"),
    (138.82, 4.91, 4.74, "Suit"),
    (139.01, 4.8, 4.63, "Suit"),
    (139.13, 4.16, 4.06, "Suit"),
    (141.67, 4.37, 4.32, "Skin"),
    (144.46, 5.18, 4.82, "Skin"),
  ]:
    row = []
    for i in range(7):
      a = i * pi / 12
      row.append(
        panel.point(
          (d * w * sin(a), h, -0.08 + r * s * cos(a)), weights("Rib", "Neck", smooth(134, 140, h))
        )
      )
    panel.join(prev, row, c, d * s)
    prev = row


def figure(rig):
  panels = Panels()
  for side, d in SIDES:
    for s in (1, -1):
      waist = shin(panels, d, s, side)
      torso = breast(panels, d, s, side, waist)
      sleeve = arm(panels, d, s, side)
      shoulder(panels, d, s, side, torso, sleeve)
    fingers(panels.skin, d, side)
  from flex import dress, support

  support(rig)
  dress(panels.skin)
  correct(panels.skin)
  return panels.skin


def tailor(rig, plan):
  figure(rig).finish(rig, plan)
