"""Secondary cloth pivots in the game bind frame. No Action owns these links."""

import bpy
from model import blender
from rig import SIDES


def links(arm, joints):
  bpy.context.view_layer.objects.active = arm
  bpy.ops.object.mode_set(mode="EDIT")
  bones = arm.data.edit_bones
  for name, parent, start, end in joints:
    bone = bones.get(name) or bones.new(name)
    bone.head, bone.tail = blender(start), blender(end)
    bone.parent = bones[parent]
  bpy.ops.object.mode_set(mode="OBJECT")


def cut_rig(arm):
  joints = [
    ("HoodRoll", "Rib", (0, 135, -5), (0, 128, -14)),
    ("Pouch", "Pelvis", (-14, 97, 5), (-17, 90, 6)),
    ("Charm", "Pelvis", (14.9, 96, 4), (18.2, 89, 6)),
  ]
  for s, d in SIDES:
    joints.append(("Cord" + s, "Rib", (d * 0.84, 133, 7.24), (d * 2.51, 128, 10.67)))
    for base, tip, side in [("Pleat", "PleatTip", 1), ("Hem", "Edge", -1)]:
      middle = (d * 11.8, 87, side * 13.2)
      joints += [
        (base + s, "Pelvis", (d * 8.5, 95.6, side * 9.0), middle),
        (tip + s, base + s, middle, (d * 15.5, 79, side * 16.4)),
      ]
  links(arm, joints)
