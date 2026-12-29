"""06 socks and Hydro Runners, centimetres transferred from Sora's profile."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from table import layout,record,wear
from tracing import start
import last


def draw(stop):
  last.sock()
  if stop=='crew':
    return
  last.outsole()
  if stop=='rubber':
    return
  last.foam()
  if stop=='foam':
    return
  import grips
  grips.anchors()
  if stop=='anchor':
    return
  grips.studs()
  if stop=='pods':
    return
  import instep
  instep.mesh()
  if stop=='knit':
    return
  instep.padding()
  if stop=='rim':
    return
  instep.guard()
  if stop=='reinforced':
    return
  instep.swell()
  if stop=='wake':
    return
  import lace
  lace.tongue()
  if stop=='tongue':
    return
  lace.hooks()
  if stop=='hooks':
    return
  lace.ties()
  if stop=='ties':
    return
  instep.bridge()
  if stop=='hydro':
    return
  raise KeyError(stop)


def run(path,stop,*args):
  import bpy
  start()
  draw(stop)
  record(path,stop,'parts' in args)
  if 'pair' in args:
    wear('form',('W','X','Z'))
    layout(path/(stop+'.png'),(0,819.,26),(305,148),[0,54,180],427)
    return
  for obj in bpy.context.scene.objects:
    source=bpy.data.objects[obj['outline']] if obj.get('outline') else obj
    if source.get('shoe')=='R' or source.get('ankle')=='R':
      obj.hide_render=True
  views=[0,51,90,158]
  if 'sole' in args:
    views=[-90,(19,-54),(0,-90),(0,83)]
  layout(path/(stop+'.png'),(102.,826.,37),(198,192),views,368)


if __name__=='__main__':
  path,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(path),*args)
