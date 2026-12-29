"""Build the head in successive, independently reviewable sections."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from table import record,layout
from tracing import start
import melon,sprig


def draw(stop,pose):
  melon.cranium(0)
  if stop=='jaw':
    return
  import earfold
  earfold.cups()
  if stop=='ear':
    return
  g=sprig.Look()
  sprig.whites(g)
  if stop=='white':
    return
  sprig.gaze(g)
  if stop=='iris':
    return
  sprig.lashes(g)
  if stop=='lash':
    return
  sprig.rims(g)
  if stop=='rims':
    return
  sprig.brows(g)
  if stop=='brows':
    return
  import specks
  specks.bridge()
  if stop=='tip':
    return
  specks.freckles()
  if stop=='sun':
    return
  raise KeyError(stop)


def run(path,stop,pose='still',*args):
  start()
  draw(stop,pose)
  record(path,stop,'parts' in args)
  layout(path/(stop+'.png'),(0,76,0),(128,145),[0,-40,45,90],352)


if __name__=='__main__':
  path,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(path),*args)
