"""Fit individual body sections to 06. The neutral training forms are temporary."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from tracing import start
from table import record,layout,wear
import plumb


def draw(stop):
  plumb.throat()
  if stop=='column':
    return
  raise KeyError(stop)


def run(path,stop,*args):
  start()
  draw(stop)
  record(path,stop,'parts' in args)
  if 'hands' in args:
    place=(157,445,30)
    size=(125,162)
    views=[0,56,98,168]
  elif 'legs' in args:
    place=(0,587,3)
    size=(314,493)
    views=[0,51,90,-166]
  else:
    wear('face')
    wear('braids')
    place=(0,109,1)
    size=(278,233)
    views=[0,43,90,145]
    if 'upper' in args:
      place,size=(0,264,0),(391,552)
    if 'all' in args:
      place,size=(0,411,2),(437,854)
      views=[0,-38,90,180]
  layout(path/(stop+'.png'),place,size,views,382)


if __name__=='__main__':
  path,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(path),*args)
