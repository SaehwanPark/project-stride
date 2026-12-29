"""07 race kit. Each piece is inspected on the matching body."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from mountain import begin
from porch import archive,include,board,task,confirm
import cotton


def make(stage):
  striped=stage not in ('tee','band','sleeve')
  cotton.shell(striped and stage!='raglan',striped)
  if stage=='tee':return
  cotton.piping()
  if stage=='band':return
  cotton.sleeves(striped)
  if stage=='sleeve':return
  cotton.panels()
  if stage in ('raglan','peaks'):return
  import printwork
  printwork.bib()
  if stage=='bib':return
  import shorts
  shorts.liner()
  if stage=='liner':return
  shorts.belt()
  if stage=='belt':return
  shorts.shell()
  if stage=='vent':return
  shorts.piping()
  if stage=='binding':return
  import knit
  knit.sock()
  if stage=='stock':return
  knit.bars()
  if stage=='bars':return
  import mitt
  mitt.palm_piece()
  if stage=='palm':return
  mitt.wrists()
  if stage=='cuff':return
  mitt.stubs()
  if stage=='roots':return
  mitt.patches()
  if stage in ('patch','kit'):return
  raise KeyError(stage)


def build(path,stage,what=''):
  begin()
  confirm(151)
  make(stage)
  if what=='parts':archive(path,stage,True)
  ignore=['U']
  stages='tee band sleeve raglan peaks bib'.split()
  if stage not in stages:ignore.append('V')
  if stage not in stages+['liner','belt','vent','binding']:ignore.append('X')
  include('body',ignore)
  file=path/(stage+'.png')
  if stage in stages:
    board(file,[0.,45.,90.,180.],(0.,275.,3.),(304.,259.),px=340)
  elif stage in ('liner','belt','vent','binding'):
    board(file,[0.,52.,90.,138.,180.],(0.,458.,-3.),(301.,252.),px=286)
  elif stage in ('stock','bars'):
    board(file,[0.,72.,112.,180.],(0.,805.,-14.),(272.,252.),px=304)
  elif stage in ('palm','cuff','roots','patch'):
    import bpy
    for ob in bpy.context.scene.objects:
      label=ob.get('edgeOf',ob.name)
      if abs(ob.data.vertices[0].co.x)<.193 or not label.endswith('L'):ob.hide_render=True
    board(file,[0.,62.,90.,-80.,143.],(158.,503.,4.),(86.,129.),px=246)
  else:
    board(file,[0.,40.,90.,180.],(0.,523.,1.),(399.,841.),px=351)


if __name__=='__main__':task(build)
