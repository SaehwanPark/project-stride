"""Preserve a soft patella, elbow tip, outer deltoid and hip volume."""

from model import smooth


def correct(mesh):
  for i, p in enumerate(mesh.points):
    x = abs(p.x)
    y, z = p.y, p.z
    d = 1 if p.x >= 0 else -1
    s = "L" if d == 1 else "R"

    def band(c, r):
      return smooth(r, 0, abs(y - c))

    def pose(key, dx, dy, dz):
      mesh.morph(key + s, i, (d * dx, dy, dz))

    if 37.1 < y < 59.6:
      k = band(48.67, 9.12)
      cap = smooth(-1.63, 4.44, z)
      pose("Knee", 0.119 * (x - 8.3) * k, (0.26 * cap - 0.13) * k, cap * 0.72 * k)
    if 92.5 < y < 117 and x > 15.04:
      k = band(104.18, 8.76) * smooth(14.4, 16.21, x)
      tip = smooth(1.67, -3.31, z)
      pose("Curl", (x - 19.24) * k * 0.143, -0.18 * k * tip, -0.67 * k * tip)
    if 115.4 < y < 137 and x > 11.36:
      k = band(129.6, 11.0) * smooth(11.4, 18.1, x)
      pose("Sleeve", 0.43 * k, 0.12 * k, 0.085 * z * k)
    if (
      74.5 < y < 101
      and 3 < x < 18.02
      and not any(n.startswith(("Hand", "Forearm", "Arm")) for n in mesh.weights[i])
    ):
      k = band(87.9, 12) * smooth(4, 11, x) * smooth(0, -5, z)
      pose("Crease", 0.374 * k, -0.23 * k, -0.671 * k)
    if 96 < y < 132 and x < 15.8:
      k = band(117, 15) * smooth(15.8, 11.3, x)
      mesh.morph("Breath", i, (p.x * k * 0.039, k * 0.42, z * 0.062 * k))
