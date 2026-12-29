"""Give the live head independent blinks, climbing expressions and pursed lips."""
import bpy
import numpy as np
from sunny import E,M,FACES,make

EXTRAS={
  'blink':(E(close=1.),M()),
  'lookL':(E(yaw=.61),M()),
  'lookR':(E(yaw=-.61),M()),
  'heavy':(E(tired=.43,sad=.16),M()),
  'puff':(E(),M(3.63,125.76,-.36,4.52,.216,.0,.91))
}
KEYS=tuple(key for key in FACES if key!='quiet')+tuple(EXTRAS)


def vertices(ob):
  result=np.empty(3*len(ob.data.vertices),dtype='f')
  ob.data.vertices.foreach_get('co',result)
  return result


def expression(label,targets,bases,peak):
  scene=bpy.context.scene
  previous=set(scene.collection.children)
  make('face',label)
  just_built=set(scene.collection.children)-previous
  moved=[]
  found=set()
  for group in just_built:
    for source in list(group.objects):
      name=source.name
      found.add(name)
      dst=targets[name]
      xyz=vertices(source)
      assert len(xyz)==len(bases[name]),(name,label)
      assert len(source.data.polygons)==len(dst.data.polygons)
      delta=np.max(np.abs(xyz-bases[name]))
      if delta>.0000001:
        if not dst.data.shape_keys:
          dst.shape_key_add(name='Basis',from_mix=False)
        key=dst.shape_key_add(name=label,from_mix=False)
        key.data.foreach_set('co',xyz)
        for frame,value in [(peak-3,.0),(peak,1.),(peak+3,.0)]:
          key.value=value
          key.keyframe_insert(data_path='value',frame=frame)
        moved.append((float(delta),name))
      mesh=source.data
      bpy.data.objects.remove(source,do_unlink=True)
      bpy.data.meshes.remove(mesh)
    bpy.data.collections.remove(group)
  assert targets.keys()==found,targets.keys()^found
  maximum,part=max(moved)
  print('EXPRESSION',label,len(moved),part,round(maximum*1000.,3),'mm')


def animate():
  FACES.update(EXTRAS)
  scene=bpy.context.scene
  groups={c.name:c for c in scene.collection.children if c.name.split()[0][2:] in tuple('ABCDEFGHIJ')}
  targets={ob.name:ob for c in groups.values() for ob in c.objects}
  bases={label:vertices(ob) for label,ob in targets.items()}
  for data in [groups,targets]:
    for name,item in data.items():item.name='Act '+name
  for i,key in enumerate(KEYS):
    expression(key,targets,bases,5+6*i)
  for data in [groups,targets]:
    for name,item in data.items():item.name=name
  assert len(KEYS)==16
  scene.frame_set(0)


def show(mix):
  for ob in bpy.context.scene.objects:
    if ob.type!='MESH' or not (keys:=ob.data.shape_keys):continue
    keys.animation_data.action=None
    for key in list(keys.key_blocks)[1:]:
      key.value=mix.get(key.name,.0)
