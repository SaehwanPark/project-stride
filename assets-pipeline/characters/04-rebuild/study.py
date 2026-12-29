"""Samples of the actual evaluated armature, fixed on a shared viewing scale."""
from math import radians
import bpy
from mathutils import Matrix,Vector
from printroom import expose

def contact_sheet(file,rig,poses,cols,width=.952,height=1.93,
                  around=(0,0,.909),px=252,tilt=0):
  scene=bpy.context.scene
  pieces=[ob for ob in scene.objects if ob.type=='MESH']
  for ob in pieces:
    ob.hide_render=True
  rows=(len(poses)+cols-1)//cols
  for i,(state,angle) in enumerate(poses):
    if isinstance(state,(float,int)):
      scene.frame_set(int(state),subframe=state-int(state))
    else:
      state.write()
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    orient=Matrix.Rotation(-radians(angle),4,'Z')@Matrix.Rotation(radians(tilt),4,'X')
    pos=((i%cols+.5-.5*cols)*width,0,(.5*rows-.5-i//cols)*height)
    mat=Matrix.Translation(pos)@orient@Matrix.Translation(-Vector(around))
    for ob in pieces:
      if ob.get('omit'):
        continue
      sample=ob.evaluated_get(dg)
      mesh=bpy.data.meshes.new_from_object(sample,preserve_all_data_layers=True,depsgraph=dg)
      frozen=bpy.data.objects.new('View',mesh)
      scene.collection.objects.link(frozen)
      frozen.matrix_world=mat@ob.matrix_world
  expose(file,cols*px,round(rows*height/width*px),max(width*cols,height*rows))
