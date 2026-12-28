"""Blender 5.3 offline export for Han Isol. See the directory README."""
from hashlib import sha256
import json
from pathlib import Path
import sys

import bpy

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))

from equipment import rack
from packet import Packet
from surfaces import groups, surface
from takes import Armature


def read(name):
  return json.loads((ROOT / name).read_text())


def main(path):
  spec = read('motion.json')
  expected = {**spec['dependencies'], spec['source']: spec['sha256']}
  for name, digest in expected.items():
    if sha256((ROOT / name).read_bytes()).hexdigest() != digest:
      raise ValueError('Motion manifest is out of date for ' + name)
  bpy.ops.wm.open_mainfile(filepath=str(ROOT / spec['source']), load_ui=False)
  scene = bpy.context.scene
  packet = Packet({
    'slot': '01', 'revision': spec['revision'], 'source': spec['sha256'],
    'restShoe': spec['restShoe'], 'gait': spec['gait'], 'clips': spec['clips'],
    'axes': {'forward': '+Z', 'up': '+Y', 'left': '+X', 'metres': 1},
  })
  rig = Armature(packet, scene.objects[spec['object']])
  parts = groups(scene, read('assembly.json'))
  default = parts.pop('DefaultPair')
  for name, objects in parts.items():
    surface(packet, rig, name, objects)
    print('01', name, flush=True)
  for name, objects, marks in rack(ROOT, read('footwear.json'), default):
    surface(packet, rig, name, objects, marks)
    print('01', name, flush=True)
  for name, clip in spec['clips'].items():
    rig.action(name, clip, spec['rate'], spec['controls']['scale'])
  data = packet.encode()
  path.write_bytes(data)
  print(path.name, sha256(data).hexdigest(), flush=True)


if __name__ == '__main__':
  target = Path(sys.argv[sys.argv.index('--') + 1])
  if target.suffix != '.glb':
    raise ValueError('Expected path to 01.glb')
  main(target.resolve())
