"""Build the accepted parts in order and stop at any independent study."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from marks import blank
from bench import keep,plate
import cheek
import smile
import focus
import concha


def face(stop,name='calm'):
  lip=smile.GRIN if name=='grin' else smile.Mouth()
  cheek.draw(lip.jaw)
  if stop=='contour':
    return
  concha.ears()
  if stop=='ears':
    return
  eyes=focus.Gaze()
  focus.eyes(eyes)
  if stop=='ivory':
    return
  focus.honey(eyes)
  if stop=='gold':
    return
  focus.upper(eyes)
  if stop=='wing':
    return
  focus.lower(eyes)
  if stop=='edge':
    return
  focus.brows(eyes)
  if stop=='arch':
    return
  smile.nose()
  if stop=='bridge':
    return
  smile.outline(lip)
  if stop=='pen':
    return
  smile.enamel(lip)
  if stop=='teeth':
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
