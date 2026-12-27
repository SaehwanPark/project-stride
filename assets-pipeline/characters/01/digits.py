"""Three poses in centimetres with the same knuckle, nail and crease loops."""

from math import cos, sin

from model import Surface, smooth, tint


def fingers(body, d, side):
  hand = "Hand" + side
  # Little finger to index. The knuckles cross the palm on a shallow arc.
  for j, (z, length, width, drop) in enumerate(
    [
      (-2.42, 5.67, 0.78, 0.55),
      (-0.82, 6.98, 0.84, -0.09),
      (0.97, 7.58, 0.87, -0.31),
      (2.79, 6.94, 0.846, 0.06),
    ]
  ):
    y = 73.11 + drop
    edge = j - 1.46

    def pose(curl):
      reach, arch, tip, splay = {
        "Run": ((21.27, 0.407), (19.52, 0.619), (17.77, 0.697), 0.177),
        "Grip": ((20.12, 0.30), (18.19, 0.307), (18.11, 0.068), -0.052),
        "Free": ((22.22, 0.429), (21.72, 0.756), (21.07, 0.962), 0.738),
      }[curl]

      def bone(point, t, r):
        a, b = point
        x = a + (1 - width) * (0.54 if curl == "Grip" else 0.12)
        return [d * x, y - b * length, z + edge * splay * t, width * r, width * r * 1.062]

      end = [tip[0] + (tip[0] - arch[0]) * 0.092, tip[1] + (tip[1] - arch[1]) * 0.09]
      return [
        [d * 22.0, 74.76, z, width * 1.2, 1.06],
        [d * 22.15, y + 0.18, z, width, width * 1.2],
        bone(reach, 0.39, 0.96),
        bone(arch, 0.68, 0.883),
        bone(tip, 0.972, 0.691),
        bone(end, 1.0, 0.224),
      ]

    def dye(t, angle, point):
      # Knuckles catch the key light. Darker nail folds keep digits apart.
      roll = abs(cos(angle))
      fold = smooth(0.076, 0, abs(t - 0.421)) + smooth(0.068, 0, abs(t - 0.626))
      return tint("ffc5a5", 1.02 - 0.077 * t - 0.132 * fold - 0.29 * roll**4 + 0.048 * sin(angle))

    sculpt(body, hand, side, [pose(cue) for cue in ("Run", "Grip", "Free")], dye, 10)

  # Root, metacarpal, first joint, distal pad. Let the thumb fold outside
  # the index finger, or lift away from its web when the hand opens.
  heel = [(d * 21.43, 79.1, 1.48, 1.13, 1.32), (d * 20.59, 76.83, 3.18, 1.46, 1.32)]
  poses = [
    [(19.66, 74.84, 4.16), (18.86, 73.27, 4.24), (18.67, 71.94, 3.97)],
    [(19.53, 74.91, 4.36), (18.16, 73.52, 4.32), (17.89, 72.36, 3.67)],
    [(20.03, 75.22, 4.94), (19.77, 73.68, 5.71), (19.81, 72.23, 6.03)],
  ]
  thumbs = []
  for a, b, c in poses:
    thumbs.append(
      heel
      + [
        (a[0] * d, a[1], a[2], 1.131, 1.16),
        (b[0] * d, b[1], b[2], 1.047, 1.003),
        (c[0] * d, c[1], c[2], 0.822, 0.764),
        (c[0] * d, c[1] - 0.292, c[2], 0.25, 0.24),
      ]
    )
  sculpt(body, hand, side, thumbs, "ffcaad", 12)


def sculpt(body, hand, side, poses, paint, n):
  start = len(body.points)
  body.sweep(poses[0], paint, hand, (0, 0, 1), steps=3, n=n)
  for key, pose in zip(("Grip", "Free"), poses[1:]):
    shape = Surface(key)
    shape.sweep(pose, paint, hand, (0, 0, 1), steps=3, n=n)
    for i, point in enumerate(shape.points, start):
      body.morph(key + side, i, point - body.points[i])
