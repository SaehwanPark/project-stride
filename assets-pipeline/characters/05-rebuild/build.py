"""Study 05 in unmarked training pieces. Replace them before fitting the uniform."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from marks import blank
from bench import keep,plate,retrieve
import power


def add(stop):
  power.neck()
  if stop=='neck':
    return
  import throw
  throw.build('R',-1,'W')
  if stop=='right':
    return
  throw.build('L',1,'X')
  if stop=='left':
    return
  import grip
  grip.palm('R',-1,'Y')
  if stop=='palm':
    return
  grip.finger('R',-1,'Thumb','Z')
  if stop=='thumb':
    return
  grip.finger('R',-1,'Index','AA')
  if stop=='index':
    return
  grip.finger('R',-1,'Middle','AB')
  if stop=='middle':
    return
  grip.finger('R',-1,'Ring','AC')
  if stop=='ring':
    return
  grip.finger('R',-1,'Little','AD')
  if stop=='little':
    return
  grip.crease('R',-1,'AE')
  if stop=='crease':
    return
  grip.palm('L',1,'AF')
  for code,ray in zip(['AG','AH','AI','AJ','AK'],grip.FINGERS):
    grip.finger('L',1,ray,code)
  grip.crease('L',1,'AL')
  if stop=='mirror':
    return
  import fit_block
  fit_block.vest()
  if stop=='vest':
    return
  fit_block.shorts()
  if stop=='shorts':
    return
  import push
  push.build('R',-1,'AO')
  if stop=='lower':
    return
  push.build('L',1,'AP')
  if stop=='athlete':
    return
  raise KeyError(stop)


def run(folder,name,*args):
  blank()
  add(name)
  keep(folder,name,'parts' in args)
  if name=='neck':
    retrieve('head')
    plate(folder/(name+'.png'),(0,192,2),209,216,[141,0,90,-38],342)
  elif 'hand' in args:
    import bpy
    left=name=='mirror'
    for o in bpy.context.scene.objects:
      o.hide_render=(o['part'].split()[0][2:] in ('V','W','X') or
                     o['part'].endswith(' R' if left else ' L'))
    angles=[138,10,92,-81,179,-22] if 'study' in args else [22,96,-36]
    plate(folder/(name+'.png'),(172 if left else -172,525,9),97,133,[-k for k in angles] if left else angles,262 if 'study' in args else 180,3)
  elif 'full' in args:
    retrieve('head')
    retrieve('curls')
    plate(folder/(name+'.png'),(0,467,-1),446,989,[132,0,90,180,-33],352)
  elif 'leg' in args:
    plate(folder/(name+'.png'),(0,732,-6),317,460,[142,0,90,180],255)
  else:
    plate(folder/(name+'.png'),(0,370,0),431,412,[142,0,90,-38],353)


if __name__=='__main__':
  root,style,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(root),style,*args)
