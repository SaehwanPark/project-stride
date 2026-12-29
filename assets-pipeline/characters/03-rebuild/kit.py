"""Fit individual accessories over the archived S115 training set."""
from pathlib import Path
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from drafting import reset
from build import attach
from studio import print_page,save
import jersey
import number
import sleeve


STEPS={'shell':jersey.shell,'binding':jersey.band}
DETAIL=((0,51,90,180,-129),(0,216,0),218,164,346)
COAT=((0,90,180,-42),(0,282,0),298,323,376)
SETTINGS={'binding':DETAIL,'shell':DETAIL}


STEPS['stream']=jersey.side_panels
SETTINGS['stream']=COAT

STEPS['cross']=jersey.crossing
SETTINGS['cross']=COAT

STEPS['bib']=number.number
SETTINGS['bib']=COAT

STEPS['blue']=sleeve.upper
SETTINGS['blue']=((0,-63,-90,180),(0,300,0),333,346,389)

STEPS['cuff']=sleeve.cuff
SETTINGS['cuff']=((0,-45,-90,180),(0,309,0),341,348,385)

def dress(stage,options,dest):
  reset()
  for key,fn in STEPS.items():
    fn()
    if key==stage:
      break
  else:
    raise KeyError(stage)
  dest.mkdir(exist_ok=True,parents=True)
  save(dest/(stage+'.blend'),'parts' in options)
  if 'alone' not in options:
    attach('athlete')
    bpy.context.scene.collection.children.unlink(bpy.data.collections['03Z02 Jersey block'])
  if 'head' in options:
    attach('ready')
    attach('tied')
  layout=SETTINGS[stage]
  print_page(dest/(stage+'.png'),*layout)


if __name__=='__main__':
  folder,stage,*opts=sys.argv[sys.argv.index('--')+1:]
  dress(stage,opts,Path(folder))
