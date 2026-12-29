"""Independent face components of the blue runner. Numbers refer to the S112 sheets."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from drafting import reset
from studio import proof
from contour import sculpt
from features import ears,bridge
from eyes import sclera,iris,lids,tips,brows,Look
from breath import Air,inside,jaw,outline_mouth

ACTING={
  'rest':(Look(),Air()),
  'smile':(Look(),Air(8.84,0,0,1.44)),
  'laugh':(Look(joy=1),Air(11.6,4.65,8,-.26,.145,3.25)),
  'run':(Look(effort=1),Air(8,1,1.34,-.7,.94,.5)),
  'prepare':(Look(horizontal=.27,below=1),Air(6.63,1.04,1.66,-.11,.19,1.13)),
  'surprise':(Look(startled=1),Air(5.1,4.31,4.17,-.09,.08,2)),
  'concern':(Look(uneasy=1),Air(7.72,.71,1.3,-.45,.74,.81,-.34)),
  'blink':(Look(closed=1),Air())
}

COLS={'oval':sculpt, 'ear':ears, 'whites':sclera, 'lagoon':iris, 'lid':lids,
      'tips':tips, 'arch':brows, 'bridge':bridge, 'breath':outline_mouth, 'ready':inside}


def build(n,mood='rest'):
  eye,lip=ACTING[mood]
  for key,draw in COLS.items():
    if draw in (sclera,iris,lids,tips,brows):
      draw(eye)
    elif draw in (inside,outline_mouth):
      draw(lip)
    else:
      draw()
    if draw==sculpt and lip.chin:
      jaw(lip)
    if key==n:
      return
  raise KeyError(n)


if __name__=='__main__':
  dest,stage,*opts=sys.argv[sys.argv.index('--')+1:]
  reset()
  build(stage,next((o for o in opts if o in ACTING),'rest'))
  proof(Path(dest),stage,opts,angles=(0,39,90,-39),center=(0,76,-5),
        width=148,height=153,px=360)
