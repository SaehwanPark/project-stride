"""Build a self-contained pre-rig model strictly from accepted part libraries."""
import hashlib
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))

import bpy
from atelier import UNIT, clean, paper, proof, save
from portrait import MOODS, build

SETS = ('ready','bolt','stance','racekit','aero')
OMIT = {'02C1-Hips','02C3-Last','Practice'}


def accepted():
  changes = {Path(path).stem:(key,path) for key,path in
             [line.split(maxsplit=1) for line in (ROOT/'s109-parts.sha256').read_text().splitlines()]}
  for n,kit in enumerate(SETS,104):
    for row in (ROOT/f's{n}.sha256').read_text().splitlines():
      key,filename = row.split(maxsplit=1)
      p = Path(filename)
      if p.parent.name == kit and p.stem not in OMIT:
        key,filename = changes.get(p.stem,(key,filename))
        path = ROOT/filename
        assert hashlib.sha256(path.read_bytes()).hexdigest() == key,filename
        yield kit,path


def lineup(mood='ready',mask=False):
  clean()
  if not mask and mood!='ready':
    build(mood,reset=False)
  used = 0
  for kit,p in accepted():
    if (kit=='ready' and (mood!='ready' or mask)) or (kit=='bolt' and mask):
      continue
    if mask and p.stem.startswith(('02D7','02D8')):
      continue
    with bpy.data.libraries.load(str(p),link=False) as (source,out):
      assert len(source.collections)==1,p
      out.collections=source.collections
    parts = out.collections[0]
    parts['source']=str(p.relative_to(ROOT))
    bpy.context.scene.collection.children.link(parts)
    used+=1
  bpy.context.view_layer.update()
  if not mask and mood=='ready':
    assert used==56,used
  return used


def print_pose(folder,stage):
  mood = stage if stage in MOODS else 'ready'
  mask = stage=='cut'
  lineup(mood,mask)
  if stage=='lineup':
    save(folder/'lineup.blend')
  if mask:
    proof(folder/'cut.png',paper(0,559,15),UNIT*391,UNIT*879,[135,180,-135],
          cell=298,clay=True)
  elif stage in MOODS:
    proof(folder/f'{mood}.png',paper(0,114,6),UNIT*366,UNIT*224,
          [0,39,-39,90],cell=403)
  else:
    proof(folder/'lineup.png',paper(0,496,14),UNIT*413,UNIT*1006,
          [0,39,90,139,180],cell=352)


if __name__ == '__main__':
  dest,stage = sys.argv[sys.argv.index('--')+1:]
  folder=Path(dest).resolve()
  folder.mkdir(parents=True,exist_ok=True)
  print_pose(folder,stage)
