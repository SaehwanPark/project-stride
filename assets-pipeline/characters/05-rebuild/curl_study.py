"""Make a proof with a fixed head. Archive only the new hair pieces."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from marks import blank
from bench import keep,plate,retrieve
import hairline


def add(stop):
  hairline.cap()
  if stop=='cap':
    return
  hairline.fray()
  if stop=='fray':
    return
  hairline.highlights()
  if stop=='combed':
    return
  import tendril
  tendril.temple("R",-1,"N")
  if stop=='right':
    return
  tendril.temple("L",1,"O")
  if stop=='left':
    return
  tendril.band()
  if stop=='gold':
    return
  raise KeyError(stop)


def run(folder,name,*args):
  blank()
  add(name)
  keep(folder,name,'parts' in args)
  retrieve('head')
  if 'large' in args:
    plate(folder/(name+'.png'),(0,99,-38),239,196,[144,0,90,-46,180,-92],464,3)
  else:
    plate(folder/(name+'.png'),(0,122,0),146,148,[140,0,90,-42],347)


if __name__=='__main__':
  root,style,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(root),style,*args)
