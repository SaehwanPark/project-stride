"""Render independent stages of the rig on the approved static figure."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bench import keep,plate
import bind_kai


def build(folder,stage,*args):
  rig,layout=bind_kai.rest()
  if stage=='rest':
    keep(folder,'rest')
    return
  raise KeyError(stage)


if __name__=='__main__':
  path,stage,*args=sys.argv[sys.argv.index('--')+1:]
  build(Path(path),stage,*args)
