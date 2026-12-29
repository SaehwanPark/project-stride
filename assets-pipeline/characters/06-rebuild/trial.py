"""Bind S145 and inspect the action keys on the assembled geometry."""
from pathlib import Path
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from tracing import HOME
from table import record
import skeleton,skin
from startline import exact


def open_stance():
  exact(145)
  bpy.ops.wm.open_mainfile(filepath=str(HOME/'stance.blend'),load_ui=False)
  return skin.install()


def run(path,stage,*args):
  if stage=='bind':
    actor=open_stance()
    record(path,stage)
    return
  bpy.ops.wm.open_mainfile(filepath=str(path.parent/args[0]/'bind.blend'),load_ui=False)
  actor=bpy.data.objects[skeleton.NAME]
  from pressure import Track
  from poses import line
  from pace import pitch
  track=Track(actor)
  if stage=='pitch':
    def key(f):
      return lambda:pitch(track,f).write()
    line(path/'pitch.png',actor,[(key(f),a) for f,a in [
        (0,90),(8,90),(16,90),(25,90),(34,90),(43,90),(48,90),(58,41),
        (13,0),(29,-41),(64,-128),(75,169)]],check=True)
    return
  if stage=='hip':
    def key(f):
      return lambda:pitch(track,f).write()
    line(path/'hip.png',actor,[(key(f),a) for f,a in [
        (13,45),(27,153),(29,8),(48,0)]],
        window=(.953,.982),focus=(0.,-.04,1.06),check=True,px=348)
    return
  if stage=='inspect':
    from poses import contact_issue
    for f in [0,16,29,48]:
      print('FRAME',f)
      pitch(track,f).write()
      bpy.context.view_layer.update()
      contact_issue()
    return
  raise KeyError(stage)


if __name__=='__main__':
  out,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(out),*args)
