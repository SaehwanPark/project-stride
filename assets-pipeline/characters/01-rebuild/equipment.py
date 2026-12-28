"""The four S66 shoes use the same flex line and their own actual rubber."""
import re

import bpy
import numpy as np

from takes import AXIS


def smooth(x):
  x = np.clip(x, 0., 1.)
  return x * x * (3. - 2. * x)


def shoe_skin(position, joints):
  # Same ball-of-foot transition and 1/1024 authoring grid as the bound
  # tempo_hybrid. The rigid heel and toe rotate around separate pivots.
  up, forward = position[:, 1] / .00216, position[:, 2] / .00216
  side = 'L' if position[:, 0].mean() > 0 else 'R'
  width = 23. + 31. * smooth((up - 7.) / 28.)
  t = smooth(.5 + (forward - 55.5) / width) * smooth((63. - up) / 16.)
  flex = np.rint(t * 1024.) / 1024.
  ids = np.zeros((len(flex), 4), 'H')
  ids[:, :2] = joints['Foot' + side], joints['Toe' + side]
  weights = np.zeros((len(flex), 4), 'f')
  weights[:, 0], weights[:, 1] = 1. - flex, flex
  return ids, weights


def linear(hex_code):
  srgb = np.array(list(bytes.fromhex(hex_code))) / 255.
  return np.where(srgb <= .04045, srgb / 12.92, ((srgb + .055) / 1.055) ** 2.4)


def colourway(colours, palette):
  stops, ink = palette
  light = colours @ [.2126, .7152, .0722]
  return np.column_stack([np.interp(light, stops, channel) for channel in ink.T])


def markers(objects):
  marks = {}
  for obj, _, _ in objects:
    if not obj.get('01 Tread'):
      continue
    for key in obj.keys():
      if re.fullmatch(r'(Ball|Tip|Heel)(Medial|Lateral|Inner|Outer)[LR]', key):
        name = key.replace('Inner', 'Medial').replace('Outer', 'Lateral')
        marks[name] = (AXIS @ obj[key]).tolist()
  if len(marks) != 12:
    raise ValueError('Incomplete shoe landmarks: ' + str(sorted(marks)))
  return marks


def rack(root, config, default):
  # Shared modules are already bound in field.blend, including the tongue
  # and laces. Load only the additional S66 modules from their native files.
  stock = {}
  for obj, part, _ in default:
    stock.setdefault(part, []).append(obj)
  for shoe, item in config['choices'].items():
    parts = []
    for part in config['shared'] + item['modules']:
      if part not in stock:
        with bpy.data.libraries.load(str(root / (part + '.blend')), link=False) as (src, dst):
          dst.collections = list(src.collections)
        stock[part] = [obj for c in dst.collections for obj in c.all_objects if obj.type == 'MESH']
      ink = item['paint'].get(part)
      palette = None
      if ink:
        palette = (config['stops'][part], np.array([linear(c) for c in config['inks'][ink]]))
      parts.extend((obj, part, palette) for obj in stock[part])
    yield shoe, parts, markers(parts)
