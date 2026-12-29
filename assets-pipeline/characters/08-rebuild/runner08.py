"""Rig the static S163 assembly in a new file. Preserve the art originals."""
import sys
from pathlib import Path
import bpy
ROOT=Path(__file__).resolve().parent
sys.path[:0]=[str(ROOT),str(ROOT.parent)]
from rack08 import entrypoint,store,verify
from links08 import RIG,frame


def build(out,stage,*options):
  verify(163)
  bpy.ops.wm.open_mainfile(filepath=str(ROOT/'stance.blend'),load_ui=False)
  layout=frame()
  rig=layout.install(RIG)
  print('BIND',len(layout),tuple(layout.arcs))
  if stage=='frame':return
  raise KeyError(stage)


if __name__=='__main__':entrypoint(build)
