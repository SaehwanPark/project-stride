"""Blender --background --factory-startup --python portrait.py -- DEST STAGE [clay]."""
from dataclasses import replace
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier import FACE, archive, clean, portrait, proof, save
from auricle import pinna
from eyes import Look, amber, brow, lash, liner, pupil, sclera
from expression import border, interior, nose, set_jaw
from skull import sculpt

MOODS = {
  'ready': Look(),
  'exhale': Look(glance=6, narrow=1, breath=1),
  'breath': Look(breath=1),
  'smile': Look(smile=1),
  'laugh': Look(joy=1, close=1),
  'wink': Look(wink=1, smile=1),
  'blink': Look(close=1),
  'alert': Look(alert=1, breath=0.85),
  'effort': Look(alert=0.56, grit=1),
}
EYES = [('sclera', sclera), ('iris', amber), ('pupils', pupil),
        ('lid', liner), ('lashes',lash), ('brows',brow)]


def build(stage='ready', reset=True):
  if reset:
    clean()
  how = MOODS.get(stage, Look())
  sculpt()
  if stage == 'skull':
    return
  pinna(1)
  pinna(-1)
  if stage == 'ears':
    return
  for tag, part in EYES:
    for side in (-1,1):
      expr = replace(how,close=1,joy=.68) if how.wink and side == 1 else how
      part(side,expr)
    if stage == tag:
      return
  nose()
  if stage == 'nose':
    return
  border(how)
  if stage == 'lips':
    return
  interior(how)
  set_jaw(how)
  if stage not in MOODS:
    raise ValueError(stage)


if __name__ == '__main__':
  dest, stage, *opts = sys.argv[sys.argv.index('--')+1:]
  folder = Path(dest).resolve()
  folder.mkdir(parents=True, exist_ok=True)
  build(stage)
  save(folder / f'{stage}.blend')
  angles = [0,39,90,-39] if 'pair' not in opts else [0,39]
  proof(folder / f'{stage}.png', portrait(0, 130, 12), FACE*260, FACE*265,
        angles, cell=348, clay='clay' in opts)
  if 'parts' in opts:
    archive(folder,stage)
