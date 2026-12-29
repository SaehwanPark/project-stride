"""Bind S145 and inspect the action keys on the assembled geometry."""
from pathlib import Path
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from tracing import HOME
from table import record
import skeleton,skin
from startline import exact


def open_stance():
  exact(145)
  bpy.ops.wm.open_mainfile(filepath=str(HOME/'stance.blend'),load_ui=False)
  return skin.install()


def run(path,stage,*args):
  if stage=='bind':
    actor=open_stance()
    record(path,stage)
    return
  raise KeyError(stage)


if __name__=='__main__':
  out,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(out),*args)
