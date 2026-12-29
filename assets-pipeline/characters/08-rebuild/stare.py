"""Staged head proofs. Positive yaw turns toward the viewer's left."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from rack08 import prepare,store,page,entrypoint
import wedge


def make(stage,mood):
  wedge.draw(.0)
  if stage=='jaw':return
  import ear08
  ear08.draw()
  if stage=='ear':return
  raise KeyError(stage)


def build(out,stage,mood='plain',save=''):
  prepare()
  make(stage,mood)
  if save=='parts':store(out,stage,True)
  page(out/(stage+'.png'),[.0,34.45,-45.,90.],(.0,85.,3.),(155.,153.),px=330)


if __name__=='__main__':entrypoint(build)
