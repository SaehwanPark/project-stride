"""Authoring entry point for Aoi's armature and deformation review."""
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))

import bpy
from atelier import save
from joints import body,hair
from weights import skin


def bind():
  bpy.ops.wm.open_mainfile(filepath=str(ROOT/'lineup.blend'))
  bpy.context.preferences.filepaths.save_version=0
  layout=body()
  chains=hair(layout)
  rig=layout.install('Aoi')
  skin(rig,layout,chains)
  for name,(prefix,*_) in chains.items():
    rig.data.bones[prefix+'A']['lock']=name
  print('ARTICULATION',len(layout),len(chains))
  return rig


if __name__=='__main__':
  dest,stage,*opts=sys.argv[sys.argv.index('--')+1:]
  folder=Path(dest).resolve()
  folder.mkdir(parents=True,exist_ok=True)
  if stage=='armature':
    rig=bind()
    save(folder/'armature.blend')
  elif stage=='Pitch':
    from strike import posture
    from pitch import RACE,cycle
    from track_tools.keys import write_take
    from dailies import strip
    bpy.ops.wm.open_mainfile(filepath=str(folder.parent/'01/armature.blend'))
    rig=bpy.data.objects['Aoi']
    keys=[(t,posture(rig,k,(l,r),(a,b))) for t,k,l,r,a,b in cycle(RACE)]
    write_take(rig,stage,keys,4.43/10.5,True)
    strip(folder,stage,[(0,90),(8,90),(16,90),(25,90),(35,90),(45.5,90)])
  else:
    from atelier import proof
    from strike import CHECKS,posture
    from track_tools.bind import freeze
    from track_tools.puppet import point
    bpy.ops.wm.open_mainfile(filepath=str(folder.parent/'01/armature.blend'))
    rig=bpy.data.objects['Aoi']
    posture(rig,*CHECKS[stage]).write()
    bpy.context.view_layer.update()
    freeze(rig)
    for side in ('L','R'):
      pads=[v.co for ob in bpy.data.collections['02G3 Rubber'].objects if
            (ob.name.endswith('.'+side) and not ob.get('edgeOf')) for v in ob.data.vertices]
      low=min(pads,key=lambda v:v.z)
      print('PAD',side,[round(x*1000,2) for x in low])
    if 'joint' in opts:
      proof(folder/f'{stage}.png',point(0,.107,1.192),.812,.546,
            [90,144,-106,-38],cell=407)
    elif 'clay' in opts:
      proof(folder/f'{stage}.png',point(0,.081,1.04),.993,1.,
            [115,36,-78],cell=435,clay=True)
    else:
      proof(folder/f'{stage}.png',point(0,.102,.814),1.33,1.75,
            [0,42,90,143,180],cell=362)
