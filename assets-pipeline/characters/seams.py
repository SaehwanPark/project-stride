"""Cut a shared panel edge through the skin, its weights and morph targets."""

from collections import defaultdict

from mathutils import Vector
from model import mix


def midpoint(body, a, b, t):
  p = body.points[a].lerp(body.points[b], t)
  dye = tuple(mix(c, d, t) for c, d in zip(body.colors[a], body.colors[b]))
  weights = defaultdict(float)
  for i, q in ((a, 1 - t), (b, t)):
    for name, weight in body.weights[i].items():
      weights[name] += weight * q
  top = sorted(weights.items(), key=lambda item: -item[1])[:4]
  total = sum(w for _, w in top)
  uv = tuple(mix(c, d, t) for c, d in zip(body.uv[a], body.uv[b]))
  v = body.vertex(p, dye, {k: w / total for k, w in top}, uv)
  for shape in body.shapes.values():
    if a in shape or b in shape:
      shape[v] = shape.get(a, Vector()).lerp(shape.get(b, Vector()), t)
  return v


def split(body, source, outline):
  faces = []
  zones = {}
  hits = {}
  level = {}

  def edge(i):
    if i not in level:
      level[i] = outline(*body.points[i])
    return level[i]

  def cross(i, j):
    key = min(i, j), max(i, j)
    if key not in hits:
      t = edge(i) / (edge(i) - edge(j))
      hits[key] = midpoint(body, i, j, t)
    return hits[key]

  def add(face, name):
    if len(face) >= 3:
      zones[len(faces)] = name
      faces.append(face)

  for index, poly in enumerate(body.faces):
    zone = body.zones.get(index, "Fingers")
    if zone != source:
      add(poly, zone)
      continue
    covered = []
    exposed = []
    for i, j in zip(poly, poly[1:] + poly[:1]):
      if edge(i) >= 0:
        covered.append(i)
      if edge(i) <= 0:
        exposed.append(i)
      if edge(i) * edge(j) < 0:
        hit = cross(i, j)
        covered.append(hit)
        exposed.append(hit)
    add(covered, zone)
    add(exposed, "Skin")
  body.faces, body.zones = faces, zones
