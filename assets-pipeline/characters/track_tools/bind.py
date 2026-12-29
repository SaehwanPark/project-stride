"""Plain Blender armature, named deformation arcs and editable vertex groups.

No body coordinates, geometry, pose values or actions are defined here.
"""
from dataclasses import dataclass
from math import floor

import bpy
from mathutils import Vector


@dataclass
class Link:
  a: Vector
  b: Vector
  parent: str


class Layout(dict):
  def __init__(self):
    super().__init__()
    self.arcs = {}

  def add(self,name,a,b,parent='',steps=1):
    assert name not in self and (not parent or parent in self),name
    assert (b-a).length>1e-4,name
    self[name]=Link(a,b,parent)
    if steps>1:
      names = [name[:-1]+str(k)+name[-1] for k in range(1,steps)]
      self.arcs[name]=[parent,*names,name]
      for index,n in enumerate(names):
        self.add(n,a,a.lerp(b,.25+.58*(index+1)/steps),parent)

  def install(self,name):
    data = bpy.data.armatures.new(name)
    ob = bpy.data.objects.new(name,data)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    ob.show_in_front=True
    data.display_type='STICK'
    bpy.ops.object.mode_set(mode='EDIT')
    for n,link in self.items():
      b = data.edit_bones.new(n)
      b.head,b.tail=link.a,link.b
      if link.parent:
        b.parent=data.edit_bones[link.parent]
      b.use_connect=False
    bpy.ops.object.mode_set(mode='OBJECT')
    for main,chain in self.arcs.items():
      data.bones[main]['arc']=','.join(chain)
    return ob

  def arc(self,name,t):
    chain=self.arcs.get(name)
    if not chain:
      return mix(self[name].parent,name,t)
    f = min(1.,max(0.,t))*(len(chain)-1)
    i = min(floor(f),len(chain)-2)
    return mix(chain[i],chain[i+1],f-i)


def ramp(value,start,stop):
  u=min(1.,max(0.,(value-start)/(stop-start)))
  return u*u*(3-2*u)


def mix(a,b,t):
  if t<=0:
    return {a:1}
  if t>=1:
    return {b:1}
  return {a:1-t,b:t}


def blend(a,b,t):
  if t<=0:
    return a
  if t>=1:
    return b
  return {n:(1-t)*a.get(n,0.)+t*b.get(n,0.) for n in a.keys()|b.keys()}


def paint(ob,rig,rule):
  buckets={}
  for v in ob.data.vertices:
    weights=rule(v)
    top=sorted(((w,n) for n,w in weights.items() if w>.0001),reverse=True)[:4]
    total=sum(w for w,_ in top)
    assert total>.97,(ob.name,v.index,weights)
    for w,n in top:
      units=round(w/total*2048)
      if units:
        buckets.setdefault(n,{}).setdefault(units,[]).append(v.index)
  for n,steps in sorted(buckets.items()):
    assert rig.data.bones.get(n),n
    group=ob.vertex_groups.new(name=n)
    for units,indices in steps.items():
      group.add(indices,units/2048,'REPLACE')
  ob.parent=rig
  deform=ob.modifiers.new('Skin','ARMATURE')
  deform.object=rig
  deform.use_deform_preserve_volume=False


def freeze(rig):
  """Use evaluated triangle positions for a proof print only, never bake over the rig."""
  graph=bpy.context.evaluated_depsgraph_get()
  for ob in list(bpy.context.scene.objects):
    if ob.type!='MESH':
      continue
    posed=ob.evaluated_get(graph)
    data=bpy.data.meshes.new_from_object(posed)
    ob.modifiers.clear()
    ob.data=data
    ob.parent=None
  bpy.data.objects.remove(rig,do_unlink=True)
