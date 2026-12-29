"""Fit the preserved 08 body to its competition layers, leaving the source intact."""
import bmesh
import bpy
from rack08 import verify,load
from grid08 import paper

TOP=['W']
BOTTOM=['H0']
SOCK=['H5L','H5R']
GLOVE=[name+k for name in ('Z','F0','F1','F2','F3','F4','Nail') for k in ('L','R')]
EXCLUDE=TOP+BOTTOM+GLOVE+SOCK


def fit(skip,sleeves=True):
  verify(160)
  load('body',skip)
  for ob in list(bpy.context.scene.objects):
    part=ob['piece']
    lower,upper=.0,999.
    if part=='V' and 'W' in skip:upper=165.
    elif part in ('XL','XR') and sleeves:lower=244.
    else:continue
    mesh=bmesh.new()
    mesh.from_mesh(ob.data)
    hidden=[v for v in mesh.verts if not lower<paper(v.co)[1]<upper]
    bmesh.ops.delete(mesh,geom=hidden,context='VERTS')
    mesh.to_mesh(ob.data)
    mesh.free()
    ob.data.update()
