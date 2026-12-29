"""02 track kit. Blender --python kit.py -- DEST STAGE [fit] [parts]."""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import UNIT, archive, clean, paper, proof, save
from jersey import panels
from number import bib
from stripes import dart
from stripes import fork_mark
from stripes import curve
from stripes import insets
from jersey import binding


def uniform(stage):
  panels()
  if stage == 'vest':
    return
  binding()
  if stage == 'bound':
    return
  insets()
  if stage == 'insets':
    return
  curve()
  if stage == 'curve':
    return
  fork_mark()
  if stage == 'fork':
    return
  dart()
  if stage == 'gold':
    return
  bib()
  if stage == 'chest':
    return
  bib(True)
  if stage == 'back':
    return
  raise ValueError(stage)


def show(folder,stage,opts):
  focus,width,height = paper(0,289,15),357,288
  if 'fit' in opts:
    from upper import torso
    from arms import sleeve
    from waist import waist
    torso(sleeve)
    waist()
  proof(folder/f'{stage}.png',focus,UNIT*width,UNIT*height,[0,39,90,140,180],
        cell=317,clay='clay' in opts)


if __name__ == '__main__':
  dest,stage,*opts = sys.argv[sys.argv.index('--')+1:]
  folder=Path(dest).resolve()
  folder.mkdir(parents=True,exist_ok=True)
  clean()
  uniform(stage)
  save(folder/f'{stage}.blend')
  show(folder,stage,opts)
  if 'parts' in opts:
    archive(folder,stage)
