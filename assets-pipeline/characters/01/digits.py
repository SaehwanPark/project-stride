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
    # Let the little finger curl under the index instead of opening as a fan.
    arc = (3 - j) / 3

    def pose(curl):
      reach, arch, tip, splay = {
        "Run": (
          (21.47 - 0.49 * arc, 0.402),
          (19.98 - 0.96 * arc, 0.63),
          (18.14 - 0.8 * arc, 0.72 - 0.25 * arc),
          0.124,
        ),
        "Grip": ((20.15, 0.337), (18.21, 0.37), (17.98, 0.09 + 0.051 * arc), 0.016),
        "Free": (
          (22.16 - 0.38 * arc, 0.418),
          (21.59 - 1.05 * arc, 0.761),
          (20.67 - 1.71 * arc, 0.946 - 0.108 * arc),
          0.41,
        ),
      }[curl]

      def bone(point, t, r):
        a, b = point
        x = a + (1 - width) * (0.54 if curl == "Grip" else 0.12)
        return [d * x, y - b * length, z + edge * splay * t, width * r, width * r * 1.062]

      end = [tip[0] + (tip[0] - arch[0]) * 0.092, tip[1] + (tip[1] - arch[1]) * 0.09]
      return [
        [d * 22.0, 74.76, z, width * 1.2, 1.06],
        [d * 22.1, y + 0.32, z, width * 1.15, width * 1.1],
        [d * 22.31, y - 0.83, z + edge * 0.04, width * 1.12, width * 1.09],
        bone(reach, 0.39, 0.96),
        bone(arch, 0.68, 0.883),
        bone(tip, 0.972, 0.691),
        bone(end, 1.0, 0.224),
      ]

    def dye(t, angle, point):
      # Knuckles catch the key light. Darker nail folds keep digits apart.
      roll = abs(cos(angle))
      fold = smooth(0.076, 0, abs(t - 0.498)) + smooth(0.068, 0, abs(t - 0.664))
      return tint("ffc5a5", 1.02 - 0.077 * t - 0.132 * fold - 0.29 * roll**4 + 0.048 * sin(angle))

    sculpt(body, hand, side, [pose(cue) for cue in ("Run", "Grip", "Free")], dye, 10)

  # Root, metacarpal, first joint, distal pad. Let the thumb fold outside
  # the index finger, or lift away from its web when the hand opens.
  heel = [(d * 21.43, 79.1, 1.48, 1.13, 1.32), (d * 20.59, 76.83, 3.18, 1.46, 1.32)]
  poses = [
    [(19.93, 74.83, 4.53), (19.17, 73.29, 4.91), (18.82, 71.91, 4.78)],
    [(19.58, 74.96, 4.58), (18.24, 73.54, 4.73), (17.79, 72.38, 4.55)],
    [(20.27, 75.12, 4.86), (19.81, 73.49, 5.52), (19.46, 72.14, 5.61)],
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
  sculpt(body, hand, side, thumbs, "ffcaad", 12, "Thumb")


def sculpt(body, hand, side, poses, paint, n, prefix=""):
  start = len(body.points)
  body.sweep(poses[0], paint, hand, (0, 0, 1), steps=3, n=n)
  for key, pose in zip(("Grip", "Free"), poses[1:]):
    shape = Surface(key)
    shape.sweep(pose, paint, hand, (0, 0, 1), steps=3, n=n)
    for i, point in enumerate(shape.points, start):
      body.morph(prefix + key + side, i, point - body.points[i])
