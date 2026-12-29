"""Freeze evaluated mesh copies for artist review. The source and keys stay intact."""
import bpy
from grid08 import PX
from rack08 import arrange,expose


def print_rows(file,cells,pose,box,cols,px,filter=None,inspect=None):
  scene=bpy.context.scene
  elements=[ob for ob in scene.objects if ob.type=='MESH' and (not filter or filter(ob))]
  rows=(len(cells)+cols-1)//cols
  width,height=box[0]*PX,box[1]*PX
  pictures=[]
  for i,(token,angle,center) in enumerate(cells):
    pose(token)
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    group=arrange(i,cols,rows,center,width,height,angle)
    copies={}
    for ob in elements:
      model=ob.evaluated_get(graph)
      mesh=bpy.data.meshes.new_from_object(model,preserve_all_data_layers=True,depsgraph=graph)
      art=bpy.data.objects.new('Plate '+ob.name,mesh)
      art.matrix_world=group@model.matrix_world
      copies[ob]=art
      pictures.append(art)
    if inspect:inspect(token,angle,copies)
  for o in scene.objects:o.hide_render=True
  for art in pictures:scene.collection.objects.link(art)
  expose(file,cols*px,round(px*height*rows/width),width*cols,height*rows)


def faces(file):
  def pose(t):bpy.context.scene.frame_set(t)
  cues=[(0,0.),(9,-34.45),(16,.0),(28,34.45),(40,-13.),(52,-34.45),
        (62,24.),(72,-27.),(79,0.),(85,12.),(92,31.),(100,65.)]
  page=[(t,a,(.0,85.,.0)) for t,a in cues]
  print_rows(file,page,pose,(177.,174.),4,287,
             lambda o:o['bundle08'] in ('face','hair') or o['piece'] in ('V','J1'))


def posture(pose):
  pose.write()
  def xyz(n):
    p=pose.origin(n)
    return tuple(round(1000.*v,2) for v in (p.x,-p.y,p.z))
  print('POSE',*(str(xyz(n)) for n in ('Head','HandL','HandR','ThighL','ShinL','FootL')))


def soles(t,a,copies):
  def z(k):
    return min(v.co.z for ob,art in copies.items() if ob.get('rubber') and ob['shoe']==k
               for v in art.data.vertices)
  print('SOLE',t,*(round(1.e3*z(k),2) for k in 'LR'))


def dash(file,rig):
  from pad08 import shoes
  from snap08 import stride,BREAK
  pose=stride(rig,shoes(rig),BREAK)
  page=[(t,a,(.0,502.,18.)) for t,a in (
    (0,90.),(7,90.),(13,90.),(16,90.),
    (25,90.),(34,90.),(42,90.),(48,90.),
    (0,34.45),(12,158.),(28,-34.45),(36,0.))]
  print_rows(file,page,lambda t:posture(pose(t/100.)),(911.,1044.),4,341,inspect=check)


def glove_clearance(t,a,copies):
  from mathutils.bvhtree import BVHTree
  import numpy as np
  def tree(mesh):
    return BVHTree.FromPolygons([v.co for v in mesh.vertices],
            [tuple(f.vertices) for f in mesh.polygons])
  # Distinguish a true intersection from overlap in the projection.
  pools=[]
  for ob,art in copies.items():
    if ob.get('original'):continue
    key=ob['piece']
    hand=ob['bundle08']=='kit' and key.startswith('G')
    if not hand and not (ob['bundle08'] in ('face','hair') or key in ('J1','P1','P4','H1L','H1R')):continue
    v=np.empty(3*len(art.data.vertices),'f')
    art.data.vertices.foreach_get('co',v)
    dots=v.reshape(-1,3)
    pools.append((hand,ob.name,dots.min(axis=0),dots.max(axis=0),art.data))
  trees={}
  def bvh(mesh):
    if mesh not in trees:trees[mesh]=tree(mesh)
    return trees[mesh]
  for glove,one,lo,hi,first in pools:
    if not glove:continue
    for other,two,x,y,second in pools:
      if other or np.any(x>hi) or np.any(y<lo):continue
      pairs=bvh(first).overlap(bvh(second))
      if pairs:print('CROSS',t,one,two,len(pairs))


def check(t,a,copies):
  soles(t,a,copies)
  glove_clearance(t,a,copies)


def flash(file,rig):
  from pad08 import shoes
  from snap08 import stride,BREAK
  from dataclasses import replace
  pads=shoes(rig)
  poses={j:stride(rig,pads,replace(BREAK,rival=.868*j)) for j in (-1,0,1)}
  def set_pose(key):
    j,t=key
    for ob in bpy.context.scene.objects:
      if ob.get('bundle08')!='face' or not ob.data.shape_keys:continue
      keys=ob.data.shape_keys
      keys.animation_data_clear()
      blend={'CheckL' if j>0 else 'CheckR':abs(j)*.7,'Line':.57,'Exhale':.794}
      for shape in list(keys.key_blocks)[1:]:
        shape.value=blend.get(shape.name,.0)
    posture(poses[j](t/100.))
  page=[((j,t),a,(.0,176.,125.)) for j,t,a in (
      (0,36,.0),(1,36,22.),(1,86,-11.),(-1,85,-34.45))]
  print_rows(file,page,set_pose,(422.,381.),4,337,inspect=glove_clearance)


def rounds(file,rig):
  from takes08 import take
  def pose(cue):
    name,t=cue
    take(rig,name)
    bpy.context.scene.frame_set(t)
    for ob in bpy.context.scene.objects:
      if ob.get('bundle08')!='face' or not ob.data.shape_keys:continue
      keys=ob.data.shape_keys
      keys.animation_data_clear()
      blend={'Breath':.78} if name in ('Coast','Heavy','Gather') else {'Line':.46,'Exhale':.724}
      if name.startswith('Guard'):blend['Check'+name[-1]]=.71
      for shape in list(keys.key_blocks)[1:]:
        shape.value=blend.get(shape.name,.0)
  page=[((label,t),a,(.0,500.,d)) for label,t,a,d in (
    ('Breathe',18,18.,6.),('LineUp',24,38.,31.),('LineUp',62,90.,89.),('LineUp',100,86.,112.),
    ('Leave',12,-35.,79.),('Leave',28,90.,122.),('Leave',50,90.,58.),('Drive',66,159.,48.),
    ('GuardL',36,16.,61.),('Reach',14,-48.,36.),('Heavy',24,77.,47.),('Coast',76,84.,.0))]
  print_rows(file,page,pose,(893.,1065.),4,301,inspect=check)


def settle(file,rig):
  from takes08 import take
  def pose(label):
    take(rig,label)
    bpy.context.scene.frame_set(22)
    for child,parent in [('WingL','Head'),('Nape','Head'),('VentL','Core')]:
      pb=rig.pose.bones
      def relative(n):
        return (pb[n].matrix@pb[n].bone.matrix_local.inverted()).to_quaternion()
      angle=relative(parent).rotation_difference(relative(child)).angle
      print('SETTLE',label,child,round(57.29578*angle,2))
  page=[(label,118.,(.0,234.,65.)) for label in ('Apex','Gather','Coast','Breathe')]
  def upper(o):
    if o['bundle08'] in ('face','hair'):return True
    return o['piece'].startswith(('J','P','V','X','Y','G'))
  print_rows(file,page,pose,(537.,576.),4,326,filter=upper)
