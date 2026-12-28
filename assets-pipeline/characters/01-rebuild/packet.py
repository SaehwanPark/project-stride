"""Write the 01 skin and curves with one native glTF accessor per attribute."""
from hashlib import sha256
import json
from pathlib import Path
import struct
import subprocess

import numpy as np

TYPES = {1: 'SCALAR', 2: 'VEC2', 3: 'VEC3', 4: 'VEC4', 16: 'MAT4'}
COMPONENT = {'f': 5126, 'B': 5121, 'H': 5123, 'I': 5125}
VERTEX, ELEMENT = 34962, 34963


class Packet:
  def __init__(self, metadata):
    self.document = {
      'asset': {'version': '2.0', 'generator': 'STRIDE 01 / Blender 5.3'},
      'scene': 0,
      'scenes': [{'name': 'FirstLane', 'nodes': [0], 'extras': metadata}],
      'nodes': [{'name': 'Iseol', 'children': []}],
      'skins': [], 'meshes': [], 'materials': [], 'animations': [],
      'accessors': [], 'bufferViews': [],
    }
    self.shared = {}
    self.blocks = {}

  def push(self, table, entry):
    entries = self.document[table]
    entries.append(entry)
    return len(entries) - 1

  def child(self, parent, **props):
    index = self.push('nodes', props)
    self.document['nodes'][parent].setdefault('children', []).append(index)
    return index

  def array(self, values, *, target=None, unit=False, bounds=False):
    if values.ndim == 1:
      values = values.reshape((-1, 1))
    count, width = values.shape
    kind = COMPONENT[values.dtype.char]
    stride = values.dtype.itemsize * width
    if not count or stride % 4:
      raise ValueError('Empty or unaligned array')
    if kind == 5126 and not np.isfinite(values).all():
      raise ValueError('Invalid float in skin or motion')
    payload = values.tobytes()
    identity = (target, kind, width, unit, bounds, sha256(payload).digest())
    if identity in self.shared:
      return self.shared[identity]
    # Each view is homogeneous. Several channels can share an input timeline.
    key = (target, kind, width)
    block = self.blocks.setdefault(key, bytearray())
    props = {
      'bufferView': list(self.blocks).index(key),
      'byteOffset': len(block),
      'componentType': kind, 'type': TYPES[width], 'count': count,
    }
    if bounds:
      props.update(min=values.min(axis=0).tolist(), max=values.max(axis=0).tolist())
    if unit:
      props['normalized'] = True
    block.extend(payload)
    index = self.push('accessors', props)
    self.shared[identity] = index
    return index

  def encode(self):
    layout = []
    for (target, kind, width), block in self.blocks.items():
      stride = width * {5121: 1, 5123: 2, 5125: 4, 5126: 4}[kind]
      view = {'byteLength': len(block)}
      if target:
        view['target'] = target
      if target == VERTEX:
        view['byteStride'] = stride
      self.push('bufferViews', view)
      layout.append(stride)
    meta = json.dumps([self.document, layout], allow_nan=False, separators=(',', ':')).encode()
    meta += b' ' * (-len(meta) % 4)
    message = b''.join([struct.pack('<I', len(meta)), meta, *self.blocks.values()])
    encoder = Path(__file__).with_name('encode.mjs')
    return subprocess.run(['node', str(encoder)], input=message,
                          stdout=subprocess.PIPE, check=True).stdout
