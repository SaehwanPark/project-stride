"""Build the accepted parts in order and stop at any independent study."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from marks import blank
from bench import keep,plate
import cheek


def face(stop,name='calm'):
  cheek.draw(0)
  if stop=='contour':
    return
  raise KeyError(stop)


def run(folder,name,*args):
  blank()
  face(name,args[0] if args else 'calm')
  keep(folder,name,'parts' in args)
  plate(folder/(name+'.png'),(0,122,10),129,125,[0,42,90,-46],348)


if __name__=='__main__':
  root,style,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(root),style,*args)
