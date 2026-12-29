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
  raise KeyError(stop)


def run(path,stop,mode='grin',*args):
  start()
  draw(stop)
  record(path,stop,'parts' in args)
  from feature import draw as face
  face('face',mode)
  place=(0,81,-8)
  shape=(193,167)
  views=[0,-43,90,174]
  if 'back' in args:
    views=[-90,-143,180,(27,68)]
  layout(path/(stop+'.png'),place,shape,views,376)


if __name__=='__main__':
  path,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(path),*args)
