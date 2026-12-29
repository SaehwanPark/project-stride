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
import timepiece
import panels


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

STEPS['strap']=timepiece.strap
SETTINGS['strap']=((0,49,104,180),(129,445,8),71,89,218)

STEPS['watch']=timepiece.case
SETTINGS['watch']=((0,36,81,118,-83),(132,442,8),52,68,256)

STEPS['hems']=panels.shorts_detail
SETTINGS['hems']=((0,40,90,180,-129),(0,450,0),346,218,325)

STEPS['trail']=lambda:panels.loose(1)
SETTINGS['trail']=((0,47,107,180),(0,450,0),313,195,380)

STEPS['both']=lambda:panels.loose(-1)
SETTINGS['both']=((0,45,88,180,-133),(0,444,0),340,209,356)

STEPS['uniform']=lambda:None
SETTINGS['uniform']=((0,90,180,-47),(0,277,0),353,575,386)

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
  if 'wrist' in options:
    scene=bpy.context.scene
    for g in tuple(scene.collection.children):
      if not g.name.startswith(('03W07','03W08','03Z03','03Z05')):
        scene.collection.children.unlink(g)
  layout=SETTINGS[stage]
  print_page(dest/(stage+'.png'),*layout)


if __name__=='__main__':
  folder,stage,*opts=sys.argv[sys.argv.index('--')+1:]
  dress(stage,opts,Path(folder))
