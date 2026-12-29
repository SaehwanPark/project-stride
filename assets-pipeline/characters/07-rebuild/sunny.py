"""Head stages on the four-view original. +90 degrees points to image left."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from mountain import begin
from porch import archive,board,task
import peach


def make(stage,mood):
  import umber
  look=umber.Mood()
  peach.shape(0.)
  if stage=='chin':return
  import shells
  shells.curves()
  if stage=='ear':return
  umber.whites(look)
  if stage=='white':return
  umber.eyes(look)
  if stage=='eyes':return
  umber.upper(look)
  if stage=='upper':return
  umber.lower(look)
  if stage=='lids':return
  umber.bows(look)
  if stage=='brow':return
  import flint
  flint.fleck()
  if stage=='nose':return
  raise KeyError(stage)


def build(path,stage,mood='quiet',what=''):
  begin()
  make(stage,mood)
  if what=='parts':archive(path,stage,True)
  board(path/(stage+'.png'),[0.,34.45,-45.,90.],(0.,88.,-6.),(158.,150.),px=329)


if __name__=='__main__':task(build)
