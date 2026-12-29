"""Review true opposing surfaces after skinning, omitting connected joint seams."""
from mathutils.bvhtree import BVHTree
import bpy
from bind_kai import tag


def surfaces(graph,objects):
  vertices=[]
  faces=[]
  for o in objects:
    src=o.evaluated_get(graph).data
    base=len(vertices)
    vertices.extend(v.co.copy() for v in src.vertices)
    faces.extend(tuple(i+base for i in f.vertices) for f in src.polygons)
  return vertices,BVHTree.FromPolygons(vertices,faces)


def hands(rig,samples):
  groups={}
  for o in rig.children:
    if 'ink' in o:
      continue
    if o.get('hand'):
      part='Hand'+o['hand']
    elif o.get('thigh') or o.get('shorts') or o.get('leg') or o.get('shoe'):
      part='Lower'
    elif tag(o) in ('A','N','O','AQ','V'):
      part='Upper'
    else:
      continue
    groups.setdefault(part,[]).append(o)
  for f,p in samples:
    if isinstance(p,tuple):
      from kicks import perform
      perform(rig,*p)
    else:
      p.write()
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    # Only include opaque boundaries. Each hand is checked against both legs.
    for near in ('Lower','Upper'):
      walls=surfaces(graph,groups[near])[1]
      for k in ('L','R'):
        verts,hand=surfaces(graph,groups['Hand'+k])
        if walls.overlap(hand):
          print('TOUCH',f,k,near,'intersects')
          continue
        closest=min(walls.find_nearest(v)[3] for v in verts)
        print('GAP',f,k,near,round(1000*closest,2))
