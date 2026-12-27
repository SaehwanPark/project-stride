"""Draw shoe labels from the same right shoe and printed upper used by the race."""

import math
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
SOURCE = HERE / "footwear/shoes.blend"
DESTINATION = HERE.parents[1] / "public/assets/characters/shoes"


def remove_left(mesh):
  # The pair is mirrored at x = 0 in the bind pose.
  work = bmesh.new()
  work.from_mesh(mesh)
  bmesh.ops.delete(work, geom=[v for v in work.verts if v.co.x > 0], context="VERTS")
  work.to_mesh(mesh)
  work.free()


def card_lights(scene, target):
  def softbox(name, offset, power, width, rgb):
    lamp = bpy.data.lights.new(name, "AREA")
    lamp.color = rgb
    lamp.size = width
    lamp.energy = power
    item = bpy.data.objects.new(name, lamp)
    scene.collection.objects.link(item)
    item.location = target + Vector(offset)
    item.rotation_euler = (-Vector(offset)).to_track_quat("-Z", "Y").to_euler()

  softbox("Key", (-0.37, -0.27, 0.53), 8.1, 0.42, (1.0, 0.925, 0.84))
  softbox("Sky", (-0.32, 0.45, 0.14), 3.45, 0.31, (0.68, 0.794, 1.0))
  softbox("Edge", (0.42, 0.23, 0.374), 11.7, 0.36, (0.92, 0.97, 1.0))


def studio(scene):
  camera = bpy.data.objects.new("Shoe card", bpy.data.cameras.new("Profile"))
  camera.data.type = "ORTHO"
  camera.data.clip_start = 0.01
  scene.collection.objects.link(camera)
  scene.camera = camera
  offset = Vector((-0.57, -0.383, 0.33))
  camera.rotation_euler = (-offset).to_track_quat("-Z", "Y").to_euler()
  camera.rotation_euler.rotate_axis("Z", math.radians(-10))
  target = Vector((-0.083, -0.059, 0.055))
  camera.location = target + offset
  card_lights(scene, target)
  scene.world = bpy.data.worlds.new("Ambient")
  scene.world.color = (0.432, 0.524, 0.69)
  scene.view_settings.view_transform = "Khronos PBR Neutral"
  scene.view_settings.exposure = -0.3
  scene.render.engine = "CYCLES"
  scene.cycles.samples = 20
  scene.cycles.seed = 132
  scene.render.film_transparent = True
  scene.render.image_settings.file_format = "PNG"
  scene.render.image_settings.color_mode = "RGBA"
  scene.render.resolution_x = 300
  scene.render.resolution_y = 158
  scene.render.resolution_percentage = 100
  return camera


def frame(camera, shoe, scene):
  q = camera.rotation_euler.to_quaternion()
  eye = q.inverted()
  points = [eye @ v.co for v in shoe.data.vertices]
  lo = Vector(min(v[i] for v in points) for i in range(3))
  hi = Vector(max(v[i] for v in points) for i in range(3))
  delta = hi - lo
  camera.location = q @ ((lo + hi) * 0.5 + Vector((0, 0, 0.68)))
  camera.data.ortho_scale = 1.073 * max(
    delta.x, delta.y * scene.render.resolution_x / scene.render.resolution_y
  )


def render(source=SOURCE, destination=DESTINATION):
  bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False)
  scene = bpy.context.scene
  camera = studio(scene)
  pairs = [obj for obj in scene.objects if obj.type == "MESH" and "id" in obj]
  if len(pairs) != 4:
    raise ValueError("Expected four race shoes")
  for shoe in pairs:
    shoe.hide_render = True
  destination.mkdir(parents=True, exist_ok=True)
  for shoe in pairs:
    remove_left(shoe.data)
    shoe.hide_render = False
    shoe.hide_set(False)
    frame(camera, shoe, scene)
    scene.render.filepath = str(destination / (shoe["id"] + ".png"))
    bpy.ops.render.render(write_still=True)
    shoe.hide_render = True


if __name__ == "__main__":
  render()
