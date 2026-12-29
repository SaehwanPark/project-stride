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
  rig=bind()
  save(folder/f'{stage}.blend')
