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


def beat(dst,rig):
  from cycle import pace
  views=[(t,90,28,(0,0,.873)) for t in [0,.089,.183,.245,.316,.412]]
  proof(dst,rig,views,1.46,1.84,305,3,lambda r,t:pace(r,t).write())


def seam(dst,rig):
  from cycle import pace
  views=[(t,a,52,(0,-.016,.959)) for t,a in [
    (.006,48),(.188,-63),(.3,33),(.544,-27),(.776,141),(.925,179)]]
  proof(dst,rig,views,1.3,1.652,349,3,lambda r,t:pace(r,t).write())


def contact(dst,rig):
  from cycle import pace
  from balance import ready
  from review_bind import views
  from limbs import strike
  print('OFF',strike(1,(.11,-.3844),59.2,11.8,.00399))
  print('ON',strike(1,(.11,.4396),3.2,0,.00084))
  views(rig, [('ready',t,ready(rig,t)) for t in (0,.47,1.22,2.1,5.2)]
        +[('stride',t,pace(rig,t)) for t in (0,.047,.16,.215,.28,.422,.5,.547,.66,.715,.78,.922)])


def start(dst,rig):
  from entrance import leave
  views=[(t,angle,52,(0,-.04,.876)) for t,angle in [
    (0,64),(.139,90),(.226,104),(.361,90),(.504,-64),(.744,-106)]]
  proof(dst,rig,views,1.4,1.84,316,3,lambda r,t:leave(r,t).write())


def after(dst,rig):
  from cycle import pace
  from gears import shifted,HUNT,CRUISE,BRAKE,QUIET,EASY,SPENT
  from entrance import settle
  def draw(r,study):
    key,t=study
    p=settle(r,t) if key=='rest' else shifted(r,t,key)
    p.write()
  variants=[(HUNT,.297,90,52),(CRUISE,.302,118,28),(SPENT,.218,45,72),
            (BRAKE,.19,90,72),(QUIET,.312,106,28),('rest',.283,30,92)]
  views=[((key,t),angle,face,(0,0,.875)) for key,t,angle,face in variants]
  proof(dst,rig,views,1.44,1.85,311,3,draw)


def stored(dst,rig):
  # Read saved Action curves and use nearby actual keys in the face study.
  from track_tools.skeleton_glb import curves
  shapes=[ob.data.shape_keys for ob in bpy.context.scene.objects
          if ob.type=='MESH' and ob.data.shape_keys]
  data=[(s,curves(s.animation_data.action)) for s in shapes]
  for s,_ in data:
    s.animation_data.action=None
  def draw(r,cue):
    label,t,face=cue
    r.animation_data.action=bpy.data.actions[label]
    bpy.context.scene.frame_set(t)
    for shape,channels in data:
      for k in list(shape.key_blocks)[1:]:
        k.value=channels[k.path_from_id('value')][0].evaluate(face)
  poses=[('Watch',121,8,57),('First',34,52,96),('ArcL',5,28,172),
         ('Balance',14,28,-66),('Balance',31,28,148),('Balance',42,28,90),
         ('Crest',16,62,32),('Brake',11,72,94),('Release',18,0,119)]
  proof(dst,rig,[((n,t,m),a,0,(0,0,.881)) for n,t,m,a in poses],
        1.471,1.872,332,3,draw)
