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
