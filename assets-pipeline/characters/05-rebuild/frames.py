"""Sample the skinned meshes. Panels share a fixed scale and common ground height."""
from math import radians
from mathutils import Matrix,Vector
import bpy
import numpy as np
from bench import print_image
from track_tools.puppet import point


def contact_sheet(dest,rig,samples,cols=4,extent=1.88,height=2.049,pixels=347,centre=(0,0,.939)):
  root=bpy.context.scene
  obs=list(rig.children)
  for o in obs:
    o.hide_render=True
  rows=(len(samples)+cols-1)//cols
  for i,(pose,angle,face) in enumerate(samples):
    if isinstance(pose,tuple):
      from kicks import perform
      perform(rig,*pose)
      # Pose the expression independently of the action frame in this
      # temporary render only. The saved shape-key actions stay intact.
      for ob in obs:
        keys=ob.data.shape_keys
        if keys:
          if keys.animation_data:
            keys.animation_data_clear()
          for key in list(keys.key_blocks)[1:]:
            key.value=float(key.name==face)
    else:
      root.frame_set(face)
      pose.write()
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    offset=Vector(((i%cols-(cols-1)*.5)*extent,0,((rows-1)*.5-i//cols)*height))
    m=Matrix.Translation(offset)@Matrix.Rotation(-radians(angle),4,'Z')@Matrix.Translation(-point(*centre))
    points=[]
    for ob in obs:
      src=ob.evaluated_get(graph)
      mesh=bpy.data.meshes.new_from_object(src)
      frame=bpy.data.objects.new('Study',mesh)
      root.collection.objects.link(frame)
      frame.matrix_world=m
      if ob.get('rubber'):
        v=np.empty(3*len(mesh.vertices),dtype='f')
        mesh.vertices.foreach_get('co',v)
        points.append(v[2::3].min())
    label=pose if isinstance(pose,tuple) else ('REACH',round(1000*getattr(pose,'reach',0.),2))
    print('SAMPLE',i,*label,'FLOOR',round(min(points)*1000,2))
  print_image(dest,max(cols*extent,rows*height),(cols*pixels,round(rows*pixels*height/extent)))


def backdrop():
  from lacquer import paint
  from marks import mesh,piece
  backdrop=piece('Guide temporary background')
  mesh(backdrop,'Contrast',[(-16,3,-16),(16,3,-16),(16,3,16),(-16,3,16)],[(0,1,2,3)],paint('#68B698'))
