"""Review each layer of the trail shoe and inspect the marked rubber surfaces."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from marks import blank
from bench import keep,plate,retrieve
import trail


def add(stop):
  trail.slab('R',-1,'BK')
  if stop=='base':
    return
  trail.channel('R',-1,'BL')
  if stop=='split':
    return
  trail.lugs('R',-1,'BM')
  if stop=='claws':
    return
  trail.siping('R',-1,'BN')
  if stop=='siping':
    return
  import upper
  upper.mesh_upper('R',-1,'BO')
  if stop=='mesh':
    return
  upper.lip('R',-1,'BP')
  if stop=='lip':
    return
  upper.counter('R',-1,'BQ')
  if stop=='heel':
    return
  upper.toe('R',-1,'BR')
  if stop=='cap':
    return
  upper.quarter('R',-1,'BS')
  if stop=='quarter':
    return
  raise KeyError(stop)


def run(folder,name,*args):
  blank()
  add(name)
  keep(folder,name,'parts' in args)
  if 'pair' in args:
    retrieve('athlete',['V','W','X','Y','Z','AA','AB','AC','AD','AE','AF','AG','AH','AI','AJ','AK','AL','AM','AN'])
    retrieve('kit',[p for p in set('A'+chr(n) for n in range(81,91))|set('B'+chr(n) for n in range(65,73))])
    plate(folder/(name+'.png'),(0,948,10),381,171,[146,0,90,180],565,2)
  else:
    underside='under' in args
    angle=(0,-90) if underside else (-31,39)
    plate(folder/(name+'.png'),(-112,957,14),189,183,[132,0,90,angle],293)


if __name__=='__main__':
  root,style,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(root),style,*args)
