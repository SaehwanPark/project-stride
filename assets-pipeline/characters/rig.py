"""Deform skeleton. All rotation deltas in the pose sheets use game axes."""

from math import radians

import bpy
from mathutils import Quaternion

from model import blender

SIDES = (("L", 1), ("R", -1))
HIP = 90.
THIGH = 41.5
SHIN = 40.5
ANKLE = HIP - THIGH - SHIN
SHOULDER = 131.
ELBOW = 104.5
WRIST = 81.
TIE = (0., 163.2, -10.5)
TAIL = (TIE, (3., 168., -18.), (6., 169., -31.), (6., 165., -44.), (5., 156., -54.))


def make_rig(name, proportions=None):
  data = bpy.data.armatures.new(name)
  arm = bpy.data.objects.new(name, data)
  bpy.context.collection.objects.link(arm)
  arm.show_in_front = True
  data.display_type = "STICK"
  bpy.context.view_layer.objects.active = arm
  arm.select_set(True)
  bpy.ops.object.mode_set(mode="EDIT")

  def bone(label, parent, start, end):
    item = data.edit_bones.new(label)
    if proportions:
      start, end = proportions.joint(label, start), proportions.joint(label, end)
    item.head, item.tail = blender(start), blender(end)
    if parent:
      item.parent = data.edit_bones[parent]

  bone("Pelvis", None, (0, HIP, 0), (0, 99, 0))
  bone("Spine", "Pelvis", (0, 99, 0), (0, 113, 0))
  bone("Rib", "Spine", (0, 113, 0), (0, 133, 0))
  bone("Neck", "Rib", (0, 133, 0), (0, 142, 0))
  bone("Head", "Neck", (0, 142, 0), (0, 165, 0))
  for suffix, d in SIDES:
    shoulder = (16.4 * d, SHOULDER, 0)
    elbow = (19.2 * d, ELBOW, 0)
    wrist = (21.6 * d, WRIST, 0)
    bone("Clavicle" + suffix, "Rib", (3 * d, 130, 0), shoulder)
    bone("Arm" + suffix, "Clavicle" + suffix, shoulder, elbow)
    bone("Forearm" + suffix, "Arm" + suffix, elbow, wrist)
    bone("Hand" + suffix, "Forearm" + suffix, wrist, (22 * d, 67, 0))
    x = 8.3 * d
    bone("Thigh" + suffix, "Pelvis", (x, HIP, 0), (x, HIP - THIGH, 0))
    bone("Shin" + suffix, "Thigh" + suffix, (x, HIP - THIGH, 0), (x, ANKLE, 0))
    bone("Foot" + suffix, "Shin" + suffix, (x, ANKLE, 0), (x, 3.5, 13))
    bone("Toe" + suffix, "Foot" + suffix, (x, 3.5, 13), (x, 3, 19))
  for i, start in enumerate(TAIL[:-1]):
    bone(f"Tail{i}", f"Tail{i - 1}" if i else "Head", start, TAIL[i + 1])
  for side, d in SIDES:
    bone("Bow" + side, "Head", TIE, (d * 6, 159., -25.))
    if proportions:
      # Cloth hangs below the bib. Do not add these joints to the shoe palette.
      waist = (7.3 * d, 107, -6.8)
      fold = (10.7 * d, 99, -13)
      bone("Hem" + side, "Spine", waist, fold)
      bone("Edge" + side, "Hem" + side, fold, (13.2 * d, 93, -19.6))
  bpy.ops.object.mode_set(mode="OBJECT")
  return arm


def delta(angles):
  pitch, yaw, roll = (radians(v) for v in angles)
  return (Quaternion((0, 0, 1), yaw)
          @ Quaternion((0, -1, 0), roll)
          @ Quaternion((1, 0, 0), pitch))


def key_pose(arm, frame, translation, angles):
  root = arm.pose.bones["Pelvis"]
  root.location = root.bone.matrix_local.to_quaternion().inverted() @ blender(translation)
  root.keyframe_insert("location", frame=frame, group="Pelvis")
  for name, rotation in angles.items():
    pb = arm.pose.bones[name]
    rest = pb.bone.matrix_local.to_quaternion()
    rotation = rotation if isinstance(rotation, Quaternion) else delta(rotation)
    q = rest.inverted() @ rotation @ rest
    if pb.rotation_quaternion.dot(q) < 0:
      q.negate()
    pb.rotation_quaternion = q
    pb.keyframe_insert("rotation_quaternion", frame=frame, group=name)


def new_action(arm, name, frames, fps):
  scene = bpy.context.scene
  scene.frame_start = 1
  scene.frame_end = frames + 1
  scene.render.fps = fps
  action = bpy.data.actions.new(name)
  arm.animation_data_create().action = action
  action.use_fake_user = True
  return action


def save(path, glb, animate=False):
  scene = bpy.context.scene
  scene.frame_set(1)
  scene.unit_settings.system = "METRIC"
  for area in bpy.context.screen.areas:
    if area.type != "VIEW_3D":
      continue
    view = area.spaces.active
    view.overlay.show_overlays = False
    view.shading.color_type = "VERTEX"
    view.shading.light = "STUDIO"
    view.region_3d.view_distance = 2.8
    view.region_3d.view_location = (0, 0, .87)
    view.region_3d.view_rotation = Quaternion((.7071, .7071, 0, 0))
  if path:
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
  if glb:
    bpy.ops.export_scene.gltf(
      filepath=str(glb), export_format="GLB", export_yup=True,
      export_extras=True, export_skins=True, export_rest_position_armature=True,
      export_animations=animate, export_animation_mode="ACTIONS",
      export_frame_range=False, export_force_sampling=True,
      export_vertex_color="ACTIVE", export_morph=True, export_morph_normal=False,
      export_copyright="Project STRIDE original production",
    )
