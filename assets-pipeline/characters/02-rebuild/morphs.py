"""Editable expressions from the same eye openings, jaw and lip contours as S104."""
import bpy
import numpy as np
from atelier import UNIT,rail
from eyes import Look
from portrait import build,MOODS

LOOKS={
  'Inhale':MOODS['breath'],'HalfBreath':Look(breath=.5),
  'Clench':MOODS['effort'],'Startled':MOODS['alert'],
  'Smile':MOODS['smile'],'Joy':MOODS['laugh'],
  'LookLeft':Look(glance=6,narrow=.77),'LookRight':Look(glance=-6,narrow=.77),
  'Narrow':Look(narrow=1),'Close':MOODS['blink'],'HalfClose':Look(close=.53),
  'OpenHalf':Look(joy=.5,close=.5),
}


def coords(ob):
  xyz=np.empty((len(ob.data.vertices),3),dtype=np.float32)
  ob.data.vertices.foreach_get('co',xyz.ravel())
  return xyz


def targets():
  variants={}
  for name,look in LOOKS.items():
    MOODS[name]=look
    build(name)
    variants[name]={ob.name:coords(ob) for ob in bpy.context.scene.objects}
  return variants


def sculpt(ob,name,points):
  if not ob.data.shape_keys:
    ob.shape_key_add(name='Base',from_mix=False)
  key=ob.shape_key_add(name=name,from_mix=False)
  key.value=0.
  key.data.foreach_set('co',points.ravel())
  return key


def expression(variants):
  masks={}
  for ob in bpy.context.scene.objects:
    if ob.type!='MESH' or len(ob['part'].split()[0])!=3:
      continue
    if ob.name not in variants['Smile']:
      continue
    rest=coords(ob)
    for name,objects in variants.items():
      xyz=objects[ob.name]
      assert xyz.shape==rest.shape,(ob.name,name)
      if np.max(np.abs(xyz-rest))>1e-7:
        sculpt(ob,name,xyz)
        masks[name]=masks.get(name,0)+1
  assert set(masks)==set(LOOKS),masks
  print('MASKS',masks)


def movement():
  # Restore deltoid and patellar volume lost to angular blending. Paint and its
  # host use the same offsets. Keep the bicep patch outside the armhole seam.
  for ob in bpy.context.scene.objects:
    if ob.type!='MESH':
      continue
    part=ob['part'].split()[0]
    if part not in ('02A1','02C2'):
      continue
    pos=coords(ob)
    x0,d0,h=pos.T/UNIT
    y,d=980-h,-d0
    for side,sign in [('L',1),('R',-1)]:
      x=sign*x0
      result=pos.copy()
      if part=='02A1':
        key='Shoulder'+side
        bulge=np.exp(-((y-229)/40)**2 - ((x-91)/21)**2)
        inner=np.clip((x-64)/18,0,1)
        result[:,0]+=sign*UNIT*bulge*inner*3.2
        result[:,1]-=UNIT*bulge*inner*(d-3)*.152
        result[:,2]+=UNIT*bulge*inner*1.9
      else:
        key='Fold'+side
        knee=np.exp(-((y-653)/24)**2 - ((x-66)/30)**2)
        result[:,0]+=UNIT*sign*knee*(x-66)*.107
        result[:,1]-=UNIT*knee*np.clip((d-28)/26,0,1)*4.3
        result[:,2]+=UNIT*knee*(652-y)*.039
      if np.max(np.abs(result-pos))>.00002:
        sculpt(ob,key,result)


def lookout():
  """Eyes lead, the lips open briefly, the jaw closes, then a blink."""
  return [(0,{}),(7,{'LookLeft':.6}),(15,{'LookLeft':1}),
          (22,{'LookLeft':1,'HalfBreath':1}),(33,{'LookLeft':.85,'Inhale':1}),
          (42,{'LookLeft':.26,'HalfBreath':1}),(49,{}),
          (55,{'HalfClose':1}),(59,{'Close':1}),(63,{'HalfClose':1}),(69,{}),
          (75,{'Narrow':.84}),(91,{'Narrow':.45}),(100,{})]


def response(rig):
  for ob in rig.children:
    if ob.type!='MESH' or not ob.data.shape_keys:
      continue
    keys=ob.data.shape_keys.key_blocks
    for key in list(keys)[1:]:
      if key.name in LOOKS:
        frames=[(t,w.get(key.name,0.)) for t,w in lookout()]
      else:
        offset=50 if key.name.endswith('R') else 0
        if key.name.startswith('Shoulder'):
          path=[(0,.33),(8,.05),(21,.55),(31,.53),(47,.28),
                (55,.14),(64,.62),(73,1),(89,.82),(100,.33)]
        else:
          path=[(0,.04),(10,.25),(23,.06),(39,.65),(53,.98),
                (63,1),(76,.6),(90,.08),(100,.04)]
        frames=[(t,rail(path,(t+offset)%100)[0]) for t in
                sorted({0,100,*[(f+offset)%100 for f,_ in path]})]
      if any(w for _,w in frames):
        for t,w in frames:
          key.value=w
          key.keyframe_insert(data_path='value',frame=t)
    anim=ob.data.shape_keys.animation_data
    if anim:
      anim.action.name='Read.'+ob.name
