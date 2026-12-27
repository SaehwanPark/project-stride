"""Shared construction of the lid and lip openings."""

from sections import depth


def move(surface, i, key, dx, dy, dz=0):
  x, y, _ = surface.points[i]
  surface.morph(key, i, (dx, dy, depth(x + dx, y + dy) - depth(x, y) + dz))


def connect(mesh, slots, outer, inner, upper, name=None):
  start = len(mesh.faces)
  mesh.link(outer, inner, False, upper)
  if name:
    for j in range(start, len(mesh.faces)):
      slots[j] = name


def fill(mesh, slots, lower, upper, name):
  for a, b, c, d in zip(lower, lower[1:], upper[1:], upper):
    slots[len(mesh.faces)] = name
    mesh.faces.append(tuple(dict.fromkeys((a, b, c, d))))
