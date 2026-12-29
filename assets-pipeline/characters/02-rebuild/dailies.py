"""Read the actual Blender action. No independent posing in the print code."""
import bpy
from atelier import proof
from track_tools.puppet import point


def strip(folder,name,marks,width=1.36,height=1.745,cell=346):
  scene=bpy.context.scene
  rig=bpy.data.objects['Aoi']
  original=list(ob for ob in scene.objects if ob.type=='MESH')
  anim=rig.animation_data
  anim.action=bpy.data.actions[name]
  anim.action_slot=anim.action.slots[0]
  copies=[]
  for i,(f,_) in enumerate(marks):
    scene.frame_set(int(f),subframe=f-int(f))
    graph=bpy.context.evaluated_depsgraph_get()
    low={'L':100.,'R':100.}
    for ob in original:
      posed=ob.evaluated_get(graph)
      data=bpy.data.meshes.new_from_object(posed)
      stamped=bpy.data.objects.new(ob.name+'.Proof',data)
      stamped['exposure']=i
      copies.append(stamped)
      if ob['part']=='02G3 Rubber' and not ob.get('edgeOf'):
        side=ob.name[-1]
        low[side]=min(low[side],min(v.co.z for v in data.vertices))
    print('PAD',name,f,*[round(t*1000,2) for t in low.values()])
  for ob in original:
    bpy.data.objects.remove(ob,do_unlink=True)
  for ob in copies:
    scene.collection.objects.link(ob)
  focus=point(0,.108,.823)
  if name=='InsideL':
    focus=point(0,.216,1.446)
    width,height,cell=.445,.389,301
  proof(folder/f'{name}.png',focus,width,height,[yaw for _,yaw in marks],cell=cell)
