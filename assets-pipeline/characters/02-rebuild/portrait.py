"""Blender --background --factory-startup --python portrait.py -- DEST STAGE [clay]."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier import FACE, archive, clean, portrait, proof, save
from skull import sculpt
from auricle import pinna
from eyes import Look, amber, brow, lash, liner, pupil, sclera


def build(stage, how=Look()):
  clean()
  sculpt()
  if stage == 'skull':
    return
  pinna(1)
  pinna(-1)
  if stage == 'ears':
    return
  for side in (-1, 1):
    sclera(side, how)
  if stage == 'sclera':
    return
  for side in (-1, 1):
    amber(side, how)
  if stage == 'iris':
    return
  for side in (-1, 1):
    pupil(side, how)
  if stage == 'pupils':
    return
  for side in (-1, 1):
    liner(side, how)
  if stage == 'lid':
    return
  for side in (-1, 1):
    lash(side, how)
  if stage == 'lashes':
    return
  for side in (-1, 1):
    brow(side, how)
  if stage == 'brows':
    return
  raise ValueError(stage)


if __name__ == '__main__':
  dest, stage, *opts = sys.argv[sys.argv.index('--')+1:]
  folder = Path(dest).resolve()
  folder.mkdir(parents=True, exist_ok=True)
  build(stage)
  if 'parts' in opts:
    archive(folder,stage)
  save(folder / f'{stage}.blend')
  proof(folder / f'{stage}.png', portrait(0, 130, 12), FACE*260, FACE*265,
        [0, 39, 90, -39], cell=348, clay='clay' in opts)
