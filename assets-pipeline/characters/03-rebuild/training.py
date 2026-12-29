"""Mina's armature and performance files. Coordinates are always metres."""
from pathlib import Path
import sys
import bpy

HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE),str(HERE.parent)]
from drafting import reset
from studio import save
from structure import anatomy
from skin import assign
import feeling
import proofs
import actions


def base():
  reset()
  bpy.ops.wm.open_mainfile(filepath=str(HERE/'mina.blend'))
  source=anatomy()
  rig=source.install('Mina')
  print('JOINTS',len(source))
  return source,rig


def compose(out,stage,opts):
  out.mkdir(exist_ok=True,parents=True)
  if opts:
    bpy.ops.wm.open_mainfile(filepath=str(Path(opts[0]).resolve()))
    rig=bpy.data.objects['Mina']
    if stage=='runner':
      actions.write(rig)
      save(out/(stage+'.blend'),False)
    else:
      getattr(proofs,stage)(out/(stage+'.png'),rig)
    return
  faces=feeling.samples() if stage=='skin' else None
  source,rig=base()
  if stage!='joints':
    assign(source,rig)
  if faces:
    feeling.attach(faces)
  save(out/(stage+'.blend'),False)


if __name__=='__main__':
  folder,stage,*options=sys.argv[sys.argv.index('--')+1:]
  compose(Path(folder),stage,options)
