"""Mina's armature and performance files. Coordinates are always metres."""
from pathlib import Path
import sys
import bpy

HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE),str(HERE.parent)]
from drafting import reset
from studio import save
from structure import anatomy


def base():
  reset()
  bpy.ops.wm.open_mainfile(filepath=str(HERE/'mina.blend'))
  source=anatomy()
  rig=source.install('Mina')
  print('JOINTS',len(source))
  return source,rig


def compose(out,stage,opts):
  out.mkdir(exist_ok=True,parents=True)
  source,rig=base()
  save(out/(stage+'.blend'),False)


if __name__=='__main__':
  folder,stage,*options=sys.argv[sys.argv.index('--')+1:]
  compose(Path(folder),stage,options)
