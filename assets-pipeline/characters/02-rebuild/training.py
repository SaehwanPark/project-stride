"""Blender authoring entry point. Run from a clean scene using the checked lineup."""
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))

import bpy
from atelier import save
from joints import body,hair
from morphs import targets,expression,movement,response
from weights import skin
from race_takes import EXTRA
from takes import BASE,play


def bind():
  variants=targets()
  bpy.ops.wm.open_mainfile(filepath=str(ROOT/'lineup.blend'))
  bpy.context.preferences.filepaths.save_version=0
  layout=body()
  chains=hair(layout)
  rig=layout.install('Aoi')
  skin(rig,layout,chains)
  expression(variants)
  movement()
  for name,(prefix,*_) in chains.items():
    rig.data.bones[prefix+'A']['lock']=name
  print('ARTICULATION',len(layout),len(chains))
  return rig


def author(folder):
  rig=bind()
  for name,data in (BASE|EXTRA).items():
    print('TAKE',name)
    play(rig,name,data)
  response(rig)
  anim=rig.animation_data
  anim.action=bpy.data.actions['Pitch']
  anim.action_slot=anim.action.slots[0]
  scene=bpy.context.scene
  scene.frame_start=0
  scene.frame_end=99
  scene.render.fps=237
  scene.render.fps_base=1
  scene.frame_set(0)
  save(folder/'runner.blend')


if __name__=='__main__':
  dest,stage,*opts=sys.argv[sys.argv.index('--')+1:]
  folder=Path(dest).resolve()
  folder.mkdir(parents=True,exist_ok=True)
  if stage=='runner':
    author(folder)
  else:
    from dailies import strip
    src=Path(opts.pop(0))
    bpy.ops.wm.open_mainfile(filepath=str(src.resolve()))
    marks=[(float(a),int(b)) for a,b in (item.split('/') for item in opts)]
    strip(folder,stage,marks)
