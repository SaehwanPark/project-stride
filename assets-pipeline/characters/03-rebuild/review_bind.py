"""Fit a bounded set of representative support and hand-to-cloth poses."""
from mathutils.bvhtree import BVHTree
import bpy


def collisions():
  bpy.context.view_layer.update()
  deps=bpy.context.evaluated_depsgraph_get()
  groups={}
  for obj in bpy.context.scene.objects:
    if obj.type!='MESH' or obj.get('ink'):
      continue
    zone=obj.get('zone')
    if zone not in ('palm','digit','arm','veil','watch'):
      continue
    if zone=='arm' and not obj.name.startswith(('Relaxed arm.L','Pace right')):
      continue
    if zone=='veil' and obj.name.startswith('Back face.'):
      continue
    side='L' if zone=='watch' else obj['side']
    label='cloth' if zone=='veil' else ('arm' if zone=='arm' else 'hand')
    vertices,faces=groups.setdefault(label+side,([],[]))
    mesh=obj.evaluated_get(deps).data
    start=len(vertices)
    vertices.extend(v.co.copy() for v in mesh.vertices)
    faces.extend(tuple(start+k for k in f.vertices) for f in mesh.polygons)
  trees={key:BVHTree.FromPolygons(*data) for key,data in groups.items()}
  return [label+s for s in 'LR' for label in ['hand','arm']
          if trees['cloth'+s].overlap(trees[label+s])]


def views(rig,poses):
  for name,t,p in poses:
    p.write()
    hit=collisions()
    print('FIT',name,t,','.join(hit) or 'clear')
