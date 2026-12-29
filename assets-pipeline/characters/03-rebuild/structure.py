"""03 pose origins, measured on the accepted assembly and in no other rig."""
from track_tools.bind import Layout
from drafting import SIDE,world

ROOT=(0,433,-3)


def xyz(series):
  return [world(tuple(series[i:i+3])) for i in range(0,len(series),3)]


def hair_id(label):
  return 'Wisp'+label.replace('.','')


def fibre_keys():
  import bpy
  for ob in bpy.context.scene.objects:
    if ob.get('spine'):
      pts=xyz(ob['spine'])
      first=min(round(ob['flex_start']*10),7)
      yield ob.name,pts,[first,first+max(1,round((10-first)*.29)),
                         first+max(2,round((10-first)*.64)),10]


def strands(rig):
  for label,pts,bounds in fibre_keys():
    parent='Head'
    for i,(a,b) in enumerate(zip(bounds,bounds[1:])):
      name=hair_id(label)+str(i)
      rig.add(name,pts[a],pts[b],parent)
      parent=name


def veil_keys():
  import bpy
  for side in SIDE:
    ob=bpy.data.objects['Front face.'+side]
    shape=xyz(ob['ribs'])
    for k in range(5):
      yield side,k,shape[5*k:5*k+5]


def panels(rig):
  for side,k,path in veil_keys():
    prev='Pelvis'
    for i in range(4):
      bone='Veil'+str(k)+str(i)+side
      rig.add(bone,path[i],path[i+1],prev)
      prev=bone


def palm(rig,side):
  import bpy
  for digit in ('Thumb','Index','Middle','Ring','Little'):
    joints=xyz(bpy.data.objects[digit+'.'+side]['joints'])
    prev='Hand'+side
    for i,(p,q) in enumerate(zip(joints,joints[1:])):
      bone=digit+str(i)+side
      rig.add(bone,p,q,prev)
      prev=bone


def limbs(rig,side,j):
  hip=world((42.75*j,433,-3))
  knee=world((47.27*j,642.51,6.23))
  ankle=world((67*j,904,-10))
  met=world((70.8*j,967.6,55.44))
  rig.add('Thigh'+side,hip,knee,'Pelvis',4)
  rig.add('Shin'+side,knee,ankle,'Thigh'+side,6)
  rig.add('Foot'+side,ankle,met,'Shin'+side,3)
  rig.add('Toe'+side,met,world((63.12*j,973,93.37)),'Foot'+side)
  socket=world((68.92*j,205,-15.36))
  elbow=world((90.23*j,322.26,-23.73))
  wrist=world((131.23*j,450.21,10.71))
  rig.add('Shoulder'+side,world((9*j,177,-11)),socket,'Rib')
  rig.add('Upper'+side,socket,elbow,'Shoulder'+side,4)
  rig.add('Lower'+side,elbow,wrist,'Upper'+side,5)
  rig.add('Hand'+side,wrist,world((143.45*j,503.4,17.25)),'Lower'+side,3)
  palm(rig,side)


def anatomy():
  rig=Layout()
  base=world((0,346,1.23))
  high=world((0,273,1.31))
  neck=world((0,162,-11.22))
  top=world((0,110.54,-9.57))
  rig.add('Pelvis',world(ROOT),base)
  rig.add('Core',base,high,'Pelvis')
  rig.add('Rib',high,neck,'Core')
  rig.add('Neck',neck,top,'Rib')
  rig.add('Head',top,world((0,31,-9.57)),'Neck')
  for side,j in SIDE.items():
    limbs(rig,side,j)
  panels(rig)
  strands(rig)
  return rig
