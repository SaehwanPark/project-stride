"""Deliver only the bound Aki in S164. The six pad pairs stay on the shoe panel."""
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parent
sys.path[:0]=[str(ROOT),str(ROOT.parent)]
from track_tools.field_glb import pack,load
from links08 import RIG
from mood08 import KEYS
from takes08 import NAMES,paint
import bpy


def exchange_pass(rig):
  # Re-key in memory against the archived S164 bind and expressions.
  rig.animation_data_clear()
  for name in NAMES:
    bpy.data.actions.remove(bpy.data.actions[name])
  paint(rig)
  for ob in bpy.context.scene.objects:
    if ob.type!='MESH' or surface(ob)!='Gloves':continue
    for i,ink in enumerate(ob.data.materials):
      if ink['paint'] not in ('#F82C78','#FB2A75'):continue
      panel=ink.copy()
      panel['paint']='#FF568D'
      panel['shade']='#89103F'
      ob.data.materials[i]=panel



def surface(ob):
  family=ob['bundle08']
  part=ob['piece']
  if family=='shoe':return 'tempo_hybrid'
  if family=='face':
    if part=='A':return 'Amber'
    if part=='B':return 'Ear'
    if part in ('C','D','E','F','G'):return 'Garnet'
    return 'Ink'
  if family=='hair':return 'Clip' if part=='U' else 'Bob'
  if family=='body':return 'Tan'
  if family=='kit':
    return {'G':'Gloves','P':'Shorts','J':'Kit08','S':'Split'}[part[0]]
  raise KeyError(ob.name)


if __name__=='__main__':
  source,rig=load(ROOT/'s164.sha256',RIG)
  assert tuple(rig['takes08'].split(','))==NAMES
  exchange_pass(rig)
  pack(Path(sys.argv[sys.argv.index('--')+1]),'Aki','08.166.1',source,
       rig,surface,'tempo_hybrid',NAMES,len(KEYS))
