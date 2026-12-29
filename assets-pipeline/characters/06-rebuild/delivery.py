"""06 in her racing suit. Keep Sora's green fibres, freckles, eyes and hydro pads."""
from pathlib import Path
import sys
import bpy

HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE),str(HERE.parent)]
from track_tools.field_glb import load,pack
import skeleton
from takes import STEPS,write
from pressure import Track
from folds06 import finish
from eyes import NAMES

SHOE='hydro_runner'


def surface(ob):
  src=bpy.context.scene.objects[ob['outline']] if ob.get('outline') else ob
  tag=src['section'].split()[0][2:]
  if src.get('shoe'):
    return SHOE
  if len(tag)==1:
    if tag=='A':return 'Apricot'
    if tag=='B':return 'Ears'
    if tag in 'CDEFG':return 'Leaf'
    if tag in 'HI':return 'Freckles'
    if tag in 'JK':return 'Laughter'
    if tag in 'LMNOPQR':return 'Forest'
    if tag in 'ST':return 'Plaits'
    if tag=='U':return 'Pins'
    if tag=='V':return 'Throat'
    if tag=='Y':return 'Legs'
  if 'AA'<=tag<='AG':return 'Hands'
  if 'AH'<=tag<='AJ':return 'Seafoam'
  if 'AK'<=tag<='AN':return 'Pine'
  if tag in ('AO','AP'):return 'Six'
  if tag=='AQ':return 'Citrus'
  if 'AR'<=tag<='AU':return 'Shorts'
  if tag=='AV':return 'Socks'
  raise ValueError((tag,ob.name))


def deliver(dest):
  sha,actor=load(HERE/'s146.sha256',skeleton.NAME)
  assert len(actor.children)==453 and len(actor.data.bones)==105
  layers=[o.data.color_attributes for o in actor.children]
  assert sum('FaceLight' in r for r in layers)==1
  print('RAMPS',sum('Satin' in r and 'SatinDark' in r for r in layers))
  crown=max(v.co.z for o in actor.children if surface(o) in ('Forest','Plaits','Pins')
            for v in o.data.vertices)
  print('CROWN',crown,crown-actor.data.bones['Head'].head_local.z)
  actor.animation_data_clear()
  for name in STEPS:
    bpy.data.actions.remove(bpy.data.actions[name])
  write(Track(actor))
  finish(actor)
  pack(dest,'Sora','06.167.1',sha,actor,surface,SHOE,list(STEPS),len(NAMES))


if __name__=='__main__':
  deliver(sys.argv[sys.argv.index('--')+1])
