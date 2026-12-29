"""Package an approved Blender performance without borrowing an athlete's rig."""
from collections import defaultdict
from hashlib import sha256
from pathlib import Path

import bpy
import numpy as np

from .container_glb import Package
from .skeleton_glb import actions,expressions,joints,vector
from .panels_glb import panel


def is_rubber(o):
  return bool(o.get('rubber'))


def sole_marks(objects):
  contacts={}
  for part in objects:
    if not (part.get('contact') and is_rubber(part)):
      continue
    tag=part['contact']
    assert tag not in contacts,tag
    contacts[tag]=vector(part.data.vertices[part['soleIndex']].co)
  required={a+b+c for a in ('Heel','Ball','Tip') for b in ('Lateral','Medial') for c in 'LR'}
  assert contacts.keys()==required,contacts.keys()^required
  def verify(exported):
    rubber=exported['POSITION'][exported['TEXCOORD_0'][:,1]==1]
    for label,v in contacts.items():
      assert np.all(rubber==v,axis=1).any(),label
    print('SHOE',len(contacts),'marks')
    return contacts
  return verify


def load(index,rig_name):
  index=Path(index)
  paths={file:sha for sha,file in (s.split(None,1) for s in index.read_text().splitlines())}
  scene=index.parent/'runner.blend'
  digest=sha256(scene.read_bytes()).hexdigest()
  assert digest==paths[scene.name],scene
  bpy.ops.wm.open_mainfile(filepath=str(scene),load_ui=False)
  return digest,bpy.data.objects[rig_name]


def pack(path,model,edition,source,rig,surface,shoe,clips,shape_count):
  path=Path(path)
  assert not path.exists(),path
  meta={'slot':edition.split('.')[0],'revision':edition,'source':source}
  dst=Package(model,meta)
  bones=joints(dst,rig)
  pieces=defaultdict(list)
  for ob in bpy.context.scene.objects:
    if ob.type=='MESH':
      pieces[surface(ob)].append(ob)
  assert shoe in pieces
  print('CAST',model,len(bones),sum(map(len,pieces.values())))
  targets=[]
  for name,objects in sorted(pieces.items()):
    contacts=sole_marks(objects) if name==shoe else None
    node,keys=panel(dst,name,objects,bones,is_rubber,contacts)
    if keys:
      targets.append((node,keys))
    print('REGION',name,len(objects),len(keys))
  morphs={k for _,keys in targets for k in keys}
  assert len(morphs)==shape_count,morphs
  print('MORPHS',sorted(morphs))
  actions(dst,rig,[bpy.data.actions[name] for name in clips])
  expressions(dst,targets,'Acting',1.)
  dst.save(path)
  print('DELIVERED',path,sha256(path.read_bytes()).hexdigest())
