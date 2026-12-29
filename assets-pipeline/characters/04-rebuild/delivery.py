"""04 field delivery from the signed S128 source and hand-painted Satin layers."""
from pathlib import Path
import sys
import bpy

HERE=Path(__file__).resolve().parent
sys.path[:0]=[str(HERE),str(HERE.parent)]
from track_tools.field_glb import load,pack
from effort import PACES

KIT='aero_carbon'


def surface(o):
  code=o['part'].split()[0][2:]
  if code[0]<='S':
    if code in ('A','B'):
      return 'Porcelain'
    if code[0] in 'CDEFG':
      return 'Amethyst'
    if code=='H':
      return 'Nose'
    if code in ('I','J'):
      return 'Voice'
    if code[0] in 'OPQ':
      return 'Fan'
    if code[0] in 'RS':
      return 'Gilt'
    return 'Silver'
  if code[0]=='T':
    return {'T01':'Throat','T03':'Arms','T05':'Hands','T06':'Hands','T08':'Legs'}[code[:3]]
  if code.startswith(('U07','U08')):
    return 'Mantle'
  if code[0]=='U':
    return 'Jersey'
  if code[0]=='V':
    return 'Gloves'
  if code[0]=='W':
    return 'Shorts' if code.startswith('W01') else 'Ankles'
  if code[0]=='X':
    return KIT
  raise ValueError(code)


def deliver(filename):
  source,rig=load(HERE/'s128.sha256','Shirayuki')
  meshes=[o.data for o in bpy.context.scene.objects if o.type=='MESH']
  assert len(meshes)==557 and len(rig.data.bones)==130
  assert sum('Satin' in m.color_attributes for m in meshes)==38
  assert 'FaceLight' in bpy.data.objects['Porcelain'].data.color_attributes
  pack(filename,'Ren','04.129.1',source,rig,surface,KIT,['Idle','Measure','Pitch',*PACES],16)


if __name__=='__main__':
  deliver(sys.argv[sys.argv.index('--')+1])
