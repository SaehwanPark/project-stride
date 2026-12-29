"""Support an animated shoe at the lowest actual lug after toe flexion."""
from math import radians,cos,sin
import numpy as np
from mathutils import Vector
from track_tools.puppet import rx,point

PATCH={}


def scan(rig):
  PATCH.clear()
  for k in 'LR':
    ankle=rig.data.bones['Foot'+k].head_local
    toe=rig.data.bones['Toe'+k].head_local
    samples=[]
    pivot=[]
    for o in rig.children:
      if not o.get('rubber') or o['shoe']!=k:
        continue
      group=o.vertex_groups.get('Toe'+k)
      for v in o.data.vertices:
        w=next((g.weight for g in v.groups if group and group.index==g.group),0.)
        ahead=(v.co-toe)*w
        tail=v.co-ankle-ahead
        sample=(*tail,*ahead)
        samples.append(sample)
        if o.get('contact','').startswith('Ball') and v.index==o['soleIndex']:
          pivot.append(sample)
    assert len(pivot)==2
    PATCH[k]=(np.array(samples).T,np.mean(pivot,axis=0))


def lift(k,pitch,flex):
  r,pad=PATCH[k]
  a,b=radians(pitch),radians(pitch+flex)
  z=sin(a)*r[1]+cos(a)*r[2]+sin(b)*r[4]+cos(b)*r[5]
  v=rx(pitch)@Vector(pad[:3])+rx(pitch+flex)@Vector(pad[3:])
  return Vector((v.x,v.y,float(min(z))))


def target(k,j,ahead,pitch,flex,width=.11):
  return point(width*j,ahead,.0012)-lift(k,pitch,flex)
