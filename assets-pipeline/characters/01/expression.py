"""Head cross sections sampled at the displaced lid height."""

from math import pi, sin

from model import mix, smooth, unit


def shut(u):
  return 148.701 + 0.952 * u - 0.226 * sin(pi * u)


def trace(pen, first, color, ridge):
  from face import lid

  for i in range(first, len(pen.points)):
    x, y, z = pen.points[i]
    s = abs(x)
    u = unit((s - 1.26) / 6.2)
    arch = sin(u * pi)
    if color == "21132a":
      choices = {
        "Ease": 1.212 - 1.82 * u + 0.138 * arch,
        "Set": 0.92 * u - 0.78,
        "Blink": -0.29 * arch,
        "Drain": 1.16 - 2.15 * u,
        "Win": 0.91 * (1 - u) - 0.22 * u,
      }
    elif color == "1a1024":
      choices = {
        "Blink": shut(u) + 0.249 + 0.13 * (s - 7) - y,
        "Set": -0.22 * (1.0 - u),
        "Ease": 0.05 * arch,
        "Drain": -0.51 * arch,
      }
      choices["Blink"] += 0.53 * (y - 150.45 - 0.1 * (s - 7))
    elif color == "lower":
      bottom, _ = lid(u)
      choices = {
        "Blink": shut(u) - bottom - 0.04,
        "Set": 0.29 * arch,
        "Ease": -0.08 * arch,
        "Win": 0.28 * arch,
        "Drain": 0.104 * arch,
      }
    elif color == "b46852":
      choices = {
        "Blink": -0.66 - 0.79 * arch,
        "Set": -0.56 * (1 - u),
        "Ease": 0.047,
        "Drain": -0.56 * arch,
      }
    else:
      continue
    for key, dy in choices.items():
      pen.morph(key, i, (0, dy, ridge(x, y + dy) - ridge(x, y)))


def act(mesh, rows, lid, ridge):
  from face import contour

  low = next(i for i, (_, name) in enumerate(rows) if name == "iris") - 1
  lip = next(i for i, (_, name) in enumerate(rows) if name == "lip")
  for i, p in enumerate(mesh.points):
    x, y, z = p
    row, j = divmod(i, 132)
    q = unit((abs(j - 48) - 6) / 29)
    t = sin(q * pi) ** 0.88
    local = row - low
    if -4 <= local <= 16 and 0 < j < 96:
      v = unit(local / 10)
      k = smooth(-4, -1, local) * smooth(17, 12, local) * smooth(0, 6, j) * smooth(96, 90, j)
      start, top = lid(q)
      top = max(top, start + 0.092)
      blink = shut(q) - mix(start + 0.054, top, v) + v * 0.019
      # Compress the upper ink with the fold. Moving both edges by the
      # full iris height otherwise leaves a heavy bar on the shut eye.
      if local > 10:
        blink -= 0.34 * min(0.88, max(0, y - top)) * t
      for key, move in [
        ("Blink", blink),
        ("Ease", t * mix(-0.08, 0.23, v)),
        ("Set", t * mix(0.29, -0.68 + 0.49 * q, v)),
        ("Win", t * mix(0.28, 0.051, v)),
        ("Drain", t * mix(0.104, -0.957, v)),
      ]:
        dy = k * move
        x1 = contour(y + dy)[1] * (j / 48 - 1)
        dz = ridge(x1, y + dy) - ridge(x, y)
        if key == "Blink" and 0 <= local <= 10:
          dz = ridge(x1, y + dy) - z
        mesh.morph(key, i, (x1 - x, dy, dz))
    if y >= 145.7:
      continue
    c = abs(j - 48) / 14
    strength = max(0.0, 1 - c * c) ** 0.84
    d = row - lip
    lower = smooth(142.608, 141.44, y) * smooth(-1, 7, z)
    fade = smooth(139.56, 142.14, y) * smooth(145.44, 143.44, y)
    # Inhale follows the chin. The five seam rows travel together even
    # when OpenLips is zero and the runner fills her chest before a push.
    scale = 0.125 if -2 <= d <= 3 else 0.05 if d == 4 else 0
    mesh.morph(
      "Inhale",
      i,
      (
        -x * 0.115 * fade * strength,
        scale * strength - 0.54 * lower,
        -0.247 * lower + 0.066 * strength * fade,
      ),
    )
    a = smooth(0, 1, c) * smooth(2.04, 1, c)
    mesh.morph(
      "Win",
      i,
      (
        x * 0.134 * fade * smooth(2.13, 0.3, c),
        (0.626 * a - 0.086 * strength) * fade,
        -0.074 * a * fade,
      ),
    )
    mesh.morph("Ease", i, (0.0, a * 0.187 * fade, 0.021 * strength * fade))
    mesh.morph("Set", i, (0.052 * x * fade * smooth(2.0, 1.0, c), -0.227 * a * fade, 0))
    mesh.morph("Drain", i, (0, -0.31 * a * fade, -0.12 * lower))
