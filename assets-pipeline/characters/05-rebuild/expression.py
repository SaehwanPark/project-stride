"""Transfer the topology-matched S131 drawings into editable shape keys."""
import bpy
import numpy as np
from bind_kai import tag
from portrait import face,TAKES,G,M


def read(verts):
  data=np.empty(3*len(verts),dtype='f')
  verts.foreach_get('co',data)
  return data


def acts():
  return {**{k:v for k,v in TAKES.items() if k!='calm'},
          'left':(G(glance=1),M()),
          'right':(G(glance=-1),M()),
          'lift':(G(up=1),M()),
          'out':(G(narrow=.42),M(6.29,-2.43,7.21,.45,.09,.193,.046,.971)),
          'press':(G(narrow=.524),M(9.01,-1.17,.036,0,.431))}


def transfer():
  group={c.name:c for c in bpy.context.scene.collection.children
         if len(c.name.split()[0])==3 and c.name[2]<='J'}
  originals={o.name:o for c in group.values() for o in c.objects}
  bases={n:read(ob.data.vertices) for n,ob in originals.items()}
  for name,c in group.items():
    c.name='Bound '+name
  for name,o in originals.items():
    o.name='Bound '+name
  count=0
  for i,(take,pose) in enumerate(acts().items()):
    TAKES[take]=pose
    face('head',take)
    centre=5+i*6
    for name,ob in originals.items():
      src=bpy.data.objects[name]
      assert src['part']==ob['part']
      moved=read(src.data.vertices)
      if np.max(np.abs(moved-bases[name]))>1e-7:
        if not ob.data.shape_keys:
          ob.shape_key_add(name='Basis',from_mix=False)
        key=ob.shape_key_add(name=take,from_mix=False)
        key.data.foreach_set('co',moved)
        for f,value in [(centre-3,0.),(centre,1.),(centre+3,0.)]:
          key.value=value
          key.keyframe_insert('value',frame=f)
        count+=1
      mesh=src.data
      bpy.data.objects.remove(src,do_unlink=True)
      bpy.data.meshes.remove(mesh)
    for name in group:
      bpy.data.collections.remove(bpy.data.collections[name])
  for name,o in originals.items():
    o.name=name
  for name,c in group.items():
    c.name=name
  bpy.context.scene.frame_set(0)
  print('FACES',len(acts()),count)
