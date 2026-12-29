"""Author editable armature Actions from poses. Preserve quaternion hemispheres."""
import bpy


def write_take(rig,name,keys,seconds,loop):
  anim=rig.animation_data_create()
  action=bpy.data.actions.new(name)
  anim.action=action
  slot=action.slots.new('OBJECT',rig.name)
  anim.action_slot=slot
  action.use_fake_user=True
  action['seconds']=seconds
  action['loop']=loop
  layer=action.layers.new('Pose')
  strip=layer.strips.new(type='KEYFRAME')
  bag=strip.channelbag(slot,ensure=True)
  frames=[f for f,_ in keys]
  action.use_frame_range=True
  action.frame_start=frames[0]
  action.frame_end=frames[-1]
  action.use_cyclic=loop
  def channels(joint,prop,values):
    path=rig.pose.bones[joint].path_from_id(prop)
    for i in range(len(values[0])):
      curve=bag.fcurves.new(path,index=i)
      points=curve.keyframe_points
      points.add(len(keys))
      points.foreach_set('co',[x for t,v in zip(frames,values) for x in (t,v[i])])
      for p in points:
        p.interpolation='BEZIER'
        p.handle_left_type=p.handle_right_type='AUTO_CLAMPED'
      curve.update()
      if loop:
        curve.modifiers.new('CYCLES')
        curve.update()
  for bone in rig.data.bones:
    n=bone.name
    if not bone.parent:
      inverse=bone.matrix_local.to_quaternion().inverted()
      channels(n,'location',[inverse @ (pose.root-bone.head_local) for _,pose in keys])
    values=[]
    for _,pose in keys:
      q=pose.local(n)
      if values and q.dot(values[-1])<0:
        q.negate()
      values.append(q)
    if any(abs(q.w)<.99999995 for q in values):
      channels(n,'rotation_quaternion',values)
  return action
