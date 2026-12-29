"""02 track kit. Blender --python kit.py -- DEST STAGE [fit] [parts]."""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import UNIT, archive, clean, paper, proof, save
from bands import wrists
from jersey import binding, panels
from number import bib
from short import plum, slash, stitches, turned, yellow
from stripes import curve, dart, fork_mark, insets

PIECES = [
  ('vest',panels), ('bound',binding), ('insets',insets), ('curve',curve),
  ('fork',fork_mark), ('gold',dart), ('chest',bib), ('back',lambda: bib(True)),
  ('plum',plum), ('turned',turned), ('slash',slash), ('wedge',yellow),
  ('tailor',stitches), ('wrist',wrists),
]


def uniform(stage='racekit'):
  for tag, fn in PIECES:
    fn()
    if stage == tag:
      return
  if stage != 'racekit':
    raise ValueError(stage)


def show(folder,stage,opts):
  focus,width,height = paper(0,289,15),357,288
  if 'cast' in opts:
    from athlete import anatomy
    anatomy(practice=False)
    focus,width,height = paper(0,376,22),391,461
  if 'bands' in opts:
    import bpy
    from palm import palm
    from upper import torso
    from arms import sleeve
    torso(sleeve)
    palm(1)
    for ob in list(bpy.context.scene.objects):
      if ob.get('part','')[:3] not in ('02A','02B','02F') or '.R' in ob.name:
        bpy.data.objects.remove(ob,do_unlink=True)
    focus,width,height = paper(150,449,23),100,103
  if 'hip' in opts:
    from legs import legs
    for s in (-1,1):
      legs(s,'thigh')
    focus,width,height = paper(0,476,23),275,185
  if 'fit' in opts:
    from upper import torso
    from arms import sleeve
    from waist import waist
    torso(sleeve)
    waist()
    if 'upper' not in opts and 'hip' in opts:
      focus,width,height = paper(0,360,22),371,438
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
