"""06. Assemble only the new uniform, then review it on Sora."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from table import layout,record,wear
from tracing import start
import raglan


def draw(stop):
  raglan.panels()
  if stop=='panels':
    return
  raise KeyError(stop)


def run(path,stop,*args):
  start()
  draw(stop)
  record(path,stop,'parts' in args)
  wear('form',('W','X','Z'))
  if 'collar' in args:
    wear('face')
    wear('braids')
    props=(0,177,-4),(213,154),[0,37,90,171],356
  elif 'shorts' in args:
    props=(0,404,0),(248,242),[0,56,90,164],395
  elif 'all' in args:
    wear('face')
    wear('braids')
    props=(0,265,0),(406,553),[0,-35,90,180],426
  elif 'mark' in args:
    props=(0,236,2),(192,161),[0,-39,152,180],355
  else:
    props=(0,276,0),(372,337),[0,-43,90,180],384
  layout(path/(stop+'.png'),*props)


if __name__=='__main__':
  path,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(path),*args)
