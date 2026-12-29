"""04 finite pose inspection for glove, arm, collar and thigh crossings."""
from itertools import product

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree


def region(tag):
  if tag.startswith(('T05','T06','V')):
    return 'hand'+tag[-1]
  if tag.startswith('T03'):
    return 'arm'+tag[-1]
  if tag.startswith(('W01','T08')):
    return 'leg'+tag[-1]
  if tag.startswith(('U07','U08')):
    return 'cape'
  if tag.startswith(('U01','U02','U04','U05')):
    return 'top'
  if tag in ('A','B'):
    return 'head'


def collisions(pieces,samples):
  groups={}
  for o in pieces:
    key=region(o['part'].split()[0][2:])
    if key and not o.get('ink'):
      groups.setdefault(key,[]).append(o)
  pairs=[]
  for k in 'LR':
    danger=['legL','legR','head','cape']
    pairs.extend(product(['hand'+k],danger+['top']))
    pairs.extend(product(['arm'+k],danger))
  for tag,pose in samples:
    pose.write()
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    boxes={}
    trees={}
    def box(o):
      if o not in boxes:
        p=np.array(o.evaluated_get(graph).bound_box)
        boxes[o]=(p.min(0),p.max(0))
      return boxes[o]
    def tree(o):
      if o not in trees:
        trees[o]=BVHTree.FromObject(o,graph)
      return trees[o]
    hits=set()
    for a,b in pairs:
      for x,y in product(groups[a],groups[b]):
        p,q=box(x)
        m,n=box(y)
        if (p>n).any() or (q<m).any():
          continue
        if tree(x).overlap(tree(y)):
          hits.add((x.name,y.name))
    if hits:
      print('CROSS',tag,len(hits),sorted(hits)[:6])
  print('INSPECT',len(samples),{k:len(v) for k,v in groups.items()})
