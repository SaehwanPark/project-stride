"""Record the pace changes and faces of 07 on the fully fitted armature."""
import bpy
from track_tools.keys import write_take
from trailroll import LINES
from climbing import run
from trailhead import grid,start,rest
import acting07

SECONDS={'Grid':5.2,'Start':.864,'Easy':.672,'Level':.511,
         'Race':1./2.28,'Climb':1./2.231,'ClearL':.441,'ClearR':.441,
         'Jump':.518,'Tired':.553,'Brake':.641,'RestL':2.68,'RestR':2.68}


def take(rig,feet,name,t):
  if name=='Grid':return grid(rig,feet,t)
  if name=='Start':return start(rig,feet,t)
  if name.startswith('Rest'):return rest(rig,feet,t,1 if name=='RestL' else -1)
  return run(rig,feet,LINES[name],t)


def free(rig):
  if rig.animation_data:rig.animation_data.action=None
  for joint in rig.pose.bones:
    joint.rotation_mode='QUATERNION'
    joint.rotation_quaternion.identity()
    joint.location=(.0,.0,.0)


def record(rig,feet):
  scene=bpy.context.scene
  scene.frame_start=0
  scene.frame_end=100
  for name,seconds in SECONDS.items():
    loop=name not in ('Grid','Start')
    keys=[(f,take(rig,feet,name,.0 if f==100 and loop else f/100.)) for f in range(101)]
    err,frame=max((pose.reach,f) for f,pose in keys)
    worst,index=min((min(pose.low.values()),f) for f,pose in keys)
    print('ACTION',name,'at',frame,'short/mm',round(1000.*err,3),
          'low/mm',round(1000.*worst,3),'at',index,flush=True)
    write_take(rig,name,keys,seconds,loop)
    free(rig)
  acting07.animate()


def cue(rig,name,frame,mix):
  def apply():
    free(rig)
    if name:
      clip=bpy.data.actions[name]
      rig.animation_data_create().action=clip
      rig.animation_data.action_slot=clip.slots[0]
    bpy.context.scene.frame_set(frame)
    acting07.show(mix)
  return apply


def screen(path,stage,rig):
  from expose import board
  from mountain import xyz
  screen=path/(stage+'.png')
  if stage=='spark':
    for ob in list(bpy.context.scene.objects):
      if ob.type!='MESH':continue
      if ob.get('seam') not in tuple('ABCDEFGHIJKLMNOP')+('QL','QR','R','SL','SR'):
        bpy.data.objects.remove(ob,do_unlink=True)
    faces=[(0.,{'smile':.93}),(-34.45,{'lookL':.56,'puff':.71}),
      (14.,{'climb':.77,'puff':.23}),(32.,{'winded':.76,'heavy':.11}),
      (-18.,{'blink':1.}),(0.,{'draw':.87,'lookR':.12}),
      (46.,{'bound':.86}),(0.,{'laugh':.95})]
    shots=[('Look'+str(i),cue(rig,None,0,mix),a) for i,(a,mix) in enumerate(faces)]
    return board(screen,rig,shots,4,(.477,.406),xyz((.0,111.,-.0)),px=326,audit=False)
  if stage=='launch':
    frames=[('Grid',0,9.),('Grid',24,66.),('Grid',72,0.),('Grid',100,-59.),
        ('Start',9,0.),('Start',17,90.),('Start',24,90.),('Start',29,90.),
        ('Start',37,90.),('Start',49,90.),('Start',56,90.),('Start',64,12.)]
  if stage=='stride':
    frames=[('Race',f,90.) for f in [0,5,12,16,24,33,42,48]]
    frames+=[('Climb',0,-32.),('Climb',16,90.),('Climb',26,161.),('Climb',82,-170.)]
  if stage=='finish':
    frames=[('Easy',8,35.),('Level',34,-70.),('ClearL',34,12.),('ClearL',85,-89.),
      ('ClearR',32,83.),('ClearR',88,-16.),('Jump',75,73.),('Tired',39,-23.),
      ('Brake',6,90.),('Brake',23,5.),('RestL',28,0.),('RestR',65,101.)]
  shots=[]
  for name,t,yaw in frames:
    mood={'Grid':'smile' if t<40 else 'serious','Start':'bound','Race':'draw',
        'Climb':'climb','ClearL':'bound','ClearR':'bound','Jump':'startled',
        'Tired':'winded','Brake':'blow','RestL':'smile','RestR':'puff'}.get(name,'puff')
    shots.append((name+str(t),cue(rig,name,t,{mood:.91}),yaw))
  board(screen,rig,shots,4)
