"""Sora's hair. Review unbound layers with her own face on a fixed grid."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from tracing import start
from table import record,layout
import fir


def draw(stop):
  fir.base()
  if stop=='cap':
    return
  fir.centre()
  if stop=='centre':
    return
  fir.arch()
  if stop=='arches':
    return
  fir.sliver()
  if stop=='split':
    return
  fir.mint()
  if stop=='mint':
    return
  import parting
  parting.wrap()
  if stop=='wrap':
    return
  parting.nape()
  if stop=='nape':
    return
  import bun
  bun.heart()
  if stop=='coil':
    return
  bun.braid()
  if stop=='rim':
    return
  bun.pins()
  if stop=='braids':
    return
  raise KeyError(stop)


def run(path,stop,mode='grin',*args):
  start()
  draw(stop)
  record(path,stop,'parts' in args)
  from feature import draw as face
  face('face',mode)
  place=(0,81,-8)
  shape=(264,186)
  views=[0,-43,90,174]
  if 'back' in args:
    shape=(264,254)
    views=[-90,-143,180,(27,68)]
  layout(path/(stop+'.png'),place,shape,views,502)


if __name__=='__main__':
  path,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(path),*args)
