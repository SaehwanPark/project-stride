"""Render actual posed Blender surfaces. Read the foot, hands and layered shorts."""
from math import radians
from mathutils import Matrix,Vector
from mathutils.bvhtree import BVHTree
import bpy,numpy as np
from mountain import LR
from porch import render


def bearing(mesh):
  xy=np.empty(3*len(mesh.vertices),dtype='f')
  mesh.vertices.foreach_get('co',xy)
  return xy.reshape((-1,3))[:,2].min()


def tree(mesh):
  return BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])


def evidence(scene,tag,meshes):
  lowest={k:1. for k,_ in LR}
  shapes={}
  for label,mesh in meshes:
    ob=scene.objects[label]
    if ob.get('rubber'):
      k=ob['shoe']
      lowest[k]=min(lowest[k],bearing(mesh))
    if ob.get('edgeOf'):continue
    if ob['seam'] in ('W','AF','AH','AA','AL','Z','ZA','AN','QL','QR','SL','SR'):
      shapes[label]=tree(mesh)
  hits=[]
  for name,thing in shapes.items():
    ob=scene.objects[name]
    for target,other in shapes.items():
      tag1,tag2=ob['seam'],scene.objects[target]['seam']
      if ((tag1 in ('Z','AL','ZA','AN') and tag2 in ('W','AH','AA','AF'))
        or (tag1 in ('QL','QR','SL','SR') and tag2=='AA')
        or (tag1 in ('W','AF') and tag2=='AH')):
        collisions=thing.overlap(other)
        if not collisions:continue
        if tag1=='AF':
          from mountain import drawing
          points=[drawing(ob.data.polygons[i].center) for i,_ in collisions]
          lo,hi=np.min(points,axis=0),np.max(points,axis=0)
          print('LINER',tag,name,target,len(points),np.rint(lo).astype(int),np.rint(hi).astype(int))
        else:hits.append((name,target))
  print('POSE',tag,'floor/mm',*(round(lowest[k]*1000.,2) for k in 'LR'),'CROSS',hits[:6])


def board(path,rig,shots,cols,field=(1.83,1.97),target=(0.,-.014,.872),px=308,audit=True):
  scene=bpy.context.scene
  source=[ob for ob in scene.objects if ob.type=='MESH']
  rows=(len(shots)+cols-1)//cols
  w,h=field
  arranged=[]
  for i,(tag,pose,yaw) in enumerate(shots):
    if callable(pose):pose()
    else:
      print('REACH',tag,round(1000.*pose.reach,2),'mm')
      pose.write()
    bpy.context.view_layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    mats=[(ob.name,bpy.data.meshes.new_from_object(ob.evaluated_get(deps))) for ob in source]
    if audit:evidence(scene,tag,mats)
    move=Matrix.Translation(((i%cols+.5-cols*.5)*w,0.,(.5*rows-.5-i//cols)*h))
    frame=move@Matrix.Rotation(-radians(yaw),4,'Z')@Matrix.Translation(-Vector(target))
    arranged.append((mats,frame))
  for ob in source:ob.hide_render=True
  for meshes,frame in arranged:
    for label,mesh in meshes:
      proof=bpy.data.objects.new('Frame '+label,mesh)
      proof.matrix_world=frame
      scene.collection.objects.link(proof)
  render(path,px*cols,round(px*h/w*rows),cols*w,rows*h)
