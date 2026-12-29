"""Move evaluated mesh snapshots only. Preserve the original rig for each pose."""
from math import radians
import bpy
from mathutils import Matrix
from studio import render


def proof(dst,rig,views,span,high,px,cols,place):
  scene=bpy.context.scene
  source=tuple(o for o in scene.objects if o.type=='MESH')
  n=(len(views)+cols-1)//cols
  for i,(sample,angle,face,center) in enumerate(views):
    scene.frame_set(face)
    place(rig,sample)
    bpy.context.view_layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    shift=Matrix.Translation(((i%cols-.5*(cols-1))*span,0,(.5*(n-1)-i//cols)*high))
    turn=Matrix.Rotation(radians(-angle),4,'Z')
    move=shift @ turn @ Matrix.Translation(tuple(-x for x in center))
    for ob in source:
      snap=bpy.data.meshes.new_from_object(ob.evaluated_get(deps))
      twin=bpy.data.objects.new('Print',snap)
      scene.collection.objects.link(twin)
      twin.matrix_world=move
  for ob in source:
    ob.hide_render=True
  render(dst,px*cols,round(px*high/span)*n,span*cols)


def watch(dst,rig):
  from balance import ready
  views=[(1.22,a,8,(0,-.115,1.31)) for a in (0,61,117,-41)]
  proof(dst,rig,views,.724,.808,354,4,lambda r,t:ready(r,t).write())


def blocks(dst,rig):
  from balance import ready
  views=[(t,a,f,(0,-.09,.875)) for t,a,f in [
    (0,35,0),(.69,56,8),(1.25,22,8),(2.27,12,28),(4.62,84,52),(5.2,-44,52)]]
  proof(dst,rig,views,.94,1.82,277,6,lambda r,t:ready(r,t).write())


def read(dst,rig):
  from balance import ready
  views=[(t,a,f,(0,-.1,1.18)) for t,a,f in [
    (0,0,0),(.62,61,8),(1.36,34,8),(2.06,35,28),(5.2,72,52)]]
  proof(dst,rig,views,.86,1.112,303,5,lambda r,t:ready(r,t).write())
