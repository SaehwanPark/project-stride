"""07 hair design. Archive the hair alone before loading the face."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from mountain import begin
from porch import confirm,archive,board,include,task
import grove


def make(stage):
  grove.base()
  if stage=='base':return
  raise KeyError(stage)


def build(path,stage,what=''):
  begin()
  confirm(149)
  make(stage)
  if what=='parts':archive(path,stage,True)
  include('face')
  if stage=='hair':
    board(path/'hair.png',[0.,34.45,-63.,90.,140.,180.],(0.,117.,-10.),(214.,238.),px=410,cols=3)
  else:
    board(path/(stage+'.png'),[0.,46.,90.,180.],(0.,84.,-6.),(176.,168.),px=355)


if __name__=='__main__':task(build)
