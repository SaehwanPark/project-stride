"""Export Mina's accepted performances and two translucent side panels."""
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
import sys

import bpy
import numpy as np

HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE),str(HERE.parent)]
from actions import TAKES
from skin import source
from track_tools.container_glb import Package
from track_tools.skeleton_glb import actions,expressions,joints,vector
from track_tools.panels_glb import panel

SHOE='tempo_hybrid'
SHEER=('ChiffonL','ChiffonR')


def surface(obj):
  ob=source(obj)
  code=ob['part'].split()[0][2:]
  if len(code)==1:
    if code in 'AB':
      return 'Oval'
    if code in 'CDEFG':
      return 'Gaze'
    if code=='H':
      return 'Nose'
    if code in 'IJ':
      return 'Mouth'
    if code in 'TU':
      return 'Coral'
    return 'Ponytail' if code in 'VWXY' else 'Crown'
  if ob.name.startswith(('Front face.','Back face.')):
    return 'Chiffon'+ob['side']
  zone=ob['zone']
  if zone=='arm':
    return 'Sleeve' if code.startswith('W') else 'Arms'
  return {
    'collar':'Tank','tank':'Tank','digit':'Hands','palm':'Hands','leg':'Legs',
    'watch':'Timepiece','shorts':'Shorts','veil':'Piping','stocking':'Socks','shoe':SHOE,
  }[zone]


def rubber(ob):
  return bool(ob.get('rubber'))


def pads(objects):
  marks={o['contact']:vector(o.data.vertices[o['soleIndex']].co)
         for o in objects if o.get('contact') and rubber(o)}
  expected={a+b+c for a in ('Heel','Ball','Tip') for b in ('Lateral','Medial') for c in 'LR'}
  assert set(marks)==expected,marks
  def checked(data):
    for name,p in marks.items():
      matches=np.all(data['POSITION']==p,axis=1) & (data['TEXCOORD_0'][:,1]==1)
      assert matches.any(),name
    return marks
  return checked


def export(path):
  blend=HERE/'runner.blend'
  fingerprint=sha256(blend.read_bytes()).hexdigest()
  assert fingerprint==(HERE/'s119.sha256').read_text().split()[0]
  bpy.ops.wm.open_mainfile(filepath=str(blend))
  rig=bpy.data.objects['Mina']
  dst=Package('Mina',{'slot':'03','revision':'03.120.1','source':fingerprint})
  dst.json['materials'].append({**dst.json['materials'][0],'name':'Sheer','alphaMode':'BLEND'})
  skeleton=joints(dst,rig)
  groups=defaultdict(list)
  for ob in bpy.context.scene.objects:
    if ob.type=='MESH':
      groups[surface(ob)].append(ob)
  assert len(skeleton)==225 and sum(map(len,groups.values()))==780
  targets=[]
  for key,parts in sorted(groups.items()):
    if key in SHEER:
      assert len(parts)==2 and all(len(ob.data.materials)==3 for ob in parts)
    node,shapes=panel(dst,key,parts,skeleton,rubber,pads(parts) if key==SHOE else None,
                      material=int(key in SHEER))
    if shapes:
      targets.append((node,shapes))
  labels={s for _,keys in targets for s in keys}
  assert len(labels)==16 and all(k in groups for k in SHEER)
  print('MORPHS',sorted(labels))
  print('HAIR',[b for b in skeleton if b.startswith('WispFan') and b.endswith('2')])
  actions(dst,rig,[bpy.data.actions[key] for key,*_ in TAKES])
  expressions(dst,targets,'Acting',1.)
  dst.save(path)
  print('DELIVERED',path,sha256(path.read_bytes()).hexdigest())


if __name__=='__main__':
  export(Path(sys.argv[sys.argv.index('--')+1]))
