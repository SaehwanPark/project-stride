"""Fit the sock inside the narrow medial quarter of the tempo shoe."""
import bpy
from grid08 import paper,world,mix,gate


def fit():
  for ob in bpy.context.scene.objects:
    if ob.get('piece') not in ('S1L','S1R'):continue
    sign=1 if ob['piece'].endswith('L') else -1
    for v in ob.data.vertices:
      x,t,z=paper(v.co)
      inside=gate(sign*x,103.,84.)
      shift=gate(z,.0,23.)
      low=gate(t,906.,928.)
      ease=low*(.149+.372*shift*inside)
      center=97.4+4.6*shift
      width=mix(sign*x,center,ease)
      v.co=world((sign*width,t,z-low*(.27*max(.0,z)+1.3)))
    ob.data.update()
