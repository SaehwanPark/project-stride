"""Render independent stages of the rig on the approved static figure."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bench import keep,plate
import bind_kai


def build(folder,stage,*args):
  if stage=='rest':
    bind_kai.rest()
    keep(folder,'rest')
    return
  if stage=='skin':
    bind_kai.skin()
    keep(folder,'skin')
    return
  if stage=='express':
    import bpy,expression
    bpy.ops.wm.open_mainfile(filepath=str((folder.parent/args[0]/'skin.blend').resolve()),load_ui=False)
    expression.transfer()
    keep(folder,'express')
    return
  raise KeyError(stage)


if __name__=='__main__':
  path,stage,*args=sys.argv[sys.argv.index('--')+1:]
  build(Path(path),stage,*args)
