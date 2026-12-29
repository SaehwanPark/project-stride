"""Rig the static S163 assembly in a new file. Preserve the art originals."""
import sys
from pathlib import Path
import bpy
ROOT=Path(__file__).resolve().parent
sys.path[:0]=[str(ROOT),str(ROOT.parent)]
from rack08 import entrypoint,store,verify
from links08 import RIG,frame


def bind(out,stage):
  verify(163)
  bpy.ops.wm.open_mainfile(filepath=str(ROOT/'stance.blend'),load_ui=False)
  layout=frame()
  rig=layout.install(RIG)
  print('BIND',len(layout),tuple(layout.arcs))
  if stage=='frame':return
  import bend08
  bend08.skin(layout,rig)
  if stage=='bind':
    store(out,stage)
    return
  raise KeyError(stage)


def work(out,name):
  file=out.parent/name
  assert file.is_file(),file
  bpy.ops.wm.open_mainfile(filepath=str(file),load_ui=False)
  return bpy.data.objects[RIG]


def build(out,stage,*options):
  if stage in ('frame','bind'):return bind(out,stage)
  if stage=='faces':
    import mood08
    bank=mood08.sample()
    work(out,options[0]+'/bind.blend')
    mood08.record(bank)
    store(out,stage)
    return
  if stage=='settle':
    rig=work(out,options[0]+'/runner.blend')
    import prints08
    return prints08.settle(out/'settle.png',rig)
  if stage=='rounds':
    rig=work(out,options[0]+'/runner.blend')
    import prints08
    return prints08.rounds(out/'rounds.png',rig)
  if stage=='runner':
    rig=work(out,options[0]+'/faces.blend')
    import takes08
    takes08.paint(rig)
    store(out,stage)
    return
  if stage=='flash':
    rig=work(out,options[0]+'/faces.blend')
    import prints08
    return prints08.flash(out/'flash.png',rig)
  if stage=='stride':
    rig=work(out,options[0]+'/faces.blend')
    import prints08
    return prints08.dash(out/'stride.png',rig)
  if stage=='look':
    work(out,options[0]+'/faces.blend')
    import prints08
    return prints08.faces(out/'look.png')
  raise KeyError(stage)


if __name__=='__main__':entrypoint(build)
