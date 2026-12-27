"""Cut printed uniform regions on the same surface as the uncovered skin."""

import bpy
from model import linear
from outfit import Outfit
from seams import split


def hue(rgb, tint):
  return tuple(x * y for x, y in zip(rgb, tint))


def tan(mesh, colour):
  skin = linear(colour)
  for i, p in enumerate(mesh.colors):
    mesh.colors[i] = hue(p, skin)


def finish(body, arm, frame, kit, tailor, jacket):
  # Locate print and skin in pattern space, before adjusting stature.
  split(body, "Suit", kit.outline)
  marks = []
  for i, face in enumerate(body.faces):
    points = [body.points[index] for index in face]
    centre = sum(points[1:], points[0].copy()) / len(points)
    marks.append(kit.panel(*centre, body.zones.get(i, "Skin")))
  flat = [v.copy() for v in body.points]
  kit.stitch(body, marks)
  frame.fit(body, tailor)
  outfit = Outfit(body, frame)
  jacket(outfit)
  outfit.build(arm)
  obj = body.build(arm)
  data = obj.data
  data.materials[0].name = "Skin"
  material = bpy.data.materials.new("Suit")
  material.use_nodes = True
  tree = material.node_tree
  image = tree.nodes.new("ShaderNodeTexImage")
  image.image = bpy.data.images.load(str(kit.texture))
  image.image.pack()
  tree.links.new(image.outputs[0], tree.nodes.get("Principled BSDF").inputs["Base Color"])
  data.materials.append(material)
  uv = data.uv_layers[0].data
  for polygon in data.polygons:
    zone = marks[polygon.index]
    if not zone:
      continue
    polygon.material_index = 1
    for k in polygon.loop_indices:
      u, v = kit.print_at(zone, *flat[data.loops[k].vertex_index])
      uv[k].uv = (u, 1 - v)
  return obj
