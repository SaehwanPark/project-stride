"""05. Review one garment component at a time on the body."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from marks import blank
from bench import keep,plate,retrieve
import cut


def add(stop):
  cut.base()
  if stop=='tank':
    return
  cut.neck_edge()
  if stop=='neck':
    return
  cut.armhole()
  if stop=='binding':
    return
  import straps
  straps.shoulder()
  if stop=='shoulder':
    return
  straps.flank(0,'AU')
  if stop=='flank':
    return
  straps.flank(1,'AV')
  if stop=='blue':
    return
  straps.flank(2,'AW')
  if stop=='pearl':
    return
  straps.cross(1,'AX')
  if stop=='under':
    return
  straps.cross(-1,'AY')
  if stop=='over':
    return
  import digits
  digits.number(True,'AZ')
  if stop=='chest':
    return
  digits.number(False,'BA')
  if stop=='back':
    return
  straps.tails()
  if stop=='hem':
    return
  raise KeyError(stop)


def run(folder,name,*args):
  blank()
  add(name)
  keep(folder,name,'parts' in args)
  retrieve('athlete',['AM'] if 'block' in args else ['AM','AN'])
  if 'full' in args:
    retrieve('head')
    retrieve('curls')
    plate(folder/(name+'.png'),(0,476,0),439,996,[143,0,90,180,-38],346)
  elif 'short' in args:
    plate(folder/(name+'.png'),(0,518,2),288,291,[138,0,90,180],297)
  elif 'wrist' in args:
    plate(folder/(name+'.png'),(-163,452,5),121,118,[141,0,90,180],273)
  elif 'ankle' in args:
    plate(folder/(name+'.png'),(104,916,-28),98,104,[142,0,-91,180],237)
  else:
    plate(folder/(name+'.png'),(0,322,8),277,292,[147,0,90,180],336)


if __name__=='__main__':
  root,style,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(root),style,*args)
