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
  raise KeyError(stop)


def run(folder,name,*args):
  blank()
  add(name)
  keep(folder,name,'parts' in args)
  if name=='neck':
    retrieve('head')
    plate(folder/(name+'.png'),(0,192,2),209,216,[141,0,90,-38],342)
  elif 'hand' in args:
    plate(folder/(name+'.png'),(-172,518,9),121,139,[138,10,92,-81,179,-22],329,3)
  elif 'full' in args:
    retrieve('head')
    retrieve('curls')
    plate(folder/(name+'.png'),(0,467,-1),446,989,[132,0,90,180,-33],352)
  elif 'leg' in args:
    plate(folder/(name+'.png'),(0,684,-6),347,535,[142,0,90,180],313)
  else:
    plate(folder/(name+'.png'),(0,370,0),431,412,[142,0,90,-38],353)


if __name__=='__main__':
  root,style,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(root),style,*args)
