"""Independent face components of the blue runner. Numbers refer to the S112 sheets."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from drafting import reset
from studio import proof
from contour import sculpt
from eyes import sclera,iris,lids,tips,brows
from features import ears,bridge

COLS={'oval':sculpt, 'ear':ears, 'whites':sclera, 'lagoon':iris, 'lid':lids, 'tips':tips, 'arch':brows, 'bridge':bridge}


def build(n):
  for key,draw in COLS.items():
    draw()
    if key==n:
      return
  raise KeyError(n)


if __name__=='__main__':
  dest,stage,*opts=sys.argv[sys.argv.index('--')+1:]
  reset()
  build(stage)
  proof(Path(dest),stage,opts,angles=(0,39,90,-39),center=(0,76,-5),
        width=148,height=153,px=360)
