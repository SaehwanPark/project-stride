"""Clothing and trims use the same deformation field as the surface beneath."""
import bpy
import skeleton
from tracing import cast,ramp
from paddle import FINGERS
from track_tools.bind import blend,paint,mix


def locked(name):
  return {name:1.}


def along(x,y,z):
  return 'L' if x>=0 else 'R'


def shoulder(layout,k,w,y):
  collar=blend(locked('Rib'),locked('Collar'+k),ramp(20.,61.,w))
  arc=layout.arc('Upper'+k,ramp(161.,225.,y))
  depth=ramp(48.,75.,w)*ramp(160.,207.,y)
  return blend(collar,arc,depth)


def sleeve(layout,k,w,y):
  if y<232:
    return shoulder(layout,k,w,y)
  if y<355:
    return layout.arc('Lower'+k,ramp(263.,332.,y))
  return layout.arc('Hand'+k,ramp(382.,423.,y))


def jersey(layout,k,w,y):
  if y<167.:
    side=shoulder(layout,k,w,y)
    return blend(side,locked('Neck'),(1.-ramp(18.,38.,w))*ramp(160.,138.,y))
  if y<235.:
    return blend(shoulder(layout,k,w,y),locked('Rib'),ramp(170.,224.,y))
  top=mix('Rib','Centre',ramp(241.,291.,y))
  low=blend(top,locked('Pelvis'),ramp(284.,319.,y))
  pull=ramp(16.,46.,w)*ramp(245.,279.,y)*ramp(313.,294.,y)*.41
  return blend(low,locked('Draw'+k),pull)


def hem(k,w,y):
  settle=mix('Centre','Pelvis',ramp(284.,319.,y))
  return blend(settle,locked('Hem'+k),ramp(5.,49.,w)*ramp(309.,350.,y))


def leg(layout,k,w,y,z):
  if y<487:
    # Allow the side of the shorts to rotate with the greater trochanter.
    hip=ramp(2.,44.,z)
    prop=ramp(362.+33.*hip,450.,y+6.*ramp(28.,82.,w))
    # Above the crease the light band stays on the pelvis during knee lift.
    prop*=1.-.29*hip*ramp(442.,402.,y)
    prop*=ramp(1.,19.,w)+(1.-ramp(1.,19.,w))*ramp(398.,445.,y)
    # At high flexion the medial gusset must stay beneath the waistband.
    prop*=1.-.46*ramp(456.,431.,y)*ramp(39.,9.,w)
    roll=layout.arc('Thigh'+k,prop)
    return blend(hem(k,w,y),roll,ramp(352.,379.,y))
  if y<769:
    shin=layout.arc('Shin'+k,ramp(533.,626.,y+.146*z))
    # The posterior calf yields to the thigh on the folded leg. Distribute
    # a little of the hinge rotation across the belly of the muscle.
    soft=.101*ramp(0.,-38.,z)*ramp(612.,668.,y)*ramp(769.,708.,y)
    return blend(shin,locked('Shin1'+k),soft)
  return layout.arc('Foot'+k,ramp(767.,811.,y))


def fingers(k,name,y):
  path=next(path for _,kind,path in FINGERS if kind==name)
  q=path.x
  first,second,third=[name+str(i)+k for i in range(3)]
  if y<q[2]:
    return mix('Hand'+k,first,ramp(q[0],q[1]+3.,y))
  if y<(q[3]+q[4])*.5:
    return mix(first,second,ramp(q[3]-5.,q[3]+4.7,y))
  return mix(second,third,ramp(q[4]-4.,q[4]+4.,y))


def rigging(layout,ob):
  tag=ob['section'].split()[0][2:]
  def weights(v):
    x,y,z=cast(v.co)
    w=abs(x)
    k=along(x,y,z)
    if tag=='P':
      if y<78.:
        return mix('Head','Fern'+k,ramp(51.,78.,y))
      if y<105.:
        return mix('Fern'+k,'Mint'+k,ramp(78.,103.,y))
      return mix('Mint'+k,'Bud'+k,ramp(108.,134.,y))
    if tag in ('S','T','U'):
      return locked('Coil'+k)
    if tag=='D':
      return locked('Eye'+k)
    if tag=='V':
      if y<128:
        return mix('Head','Neck',ramp(102.,127.,y))
      return mix('Neck','Rib',ramp(141.,167.,y))
    if ob.get('finger'):
      return fingers(k,ob['finger'],y)
    if ob.get('palm'):
      return layout.arc('Hand'+k,ramp(382.,423.,y))
    if ob.get('arm'):
      return sleeve(layout,k,w,y)
    if tag in ('AH','AI','AJ','AO','AP'):
      return jersey(layout,k,w,y)
    if tag=='AQ':
      return hem(k,w,y)
    if ob.get('shoe'):
      return mix('Foot'+k,'Toe'+k,ramp(57.,74.,z))
    if tag in ('Y','AV','AR','AS','AT','AU'):
      return leg(layout,k,w,y,z)
    assert len(tag)==1 and tag<'V',tag
    return locked('Head')
  return weights


def tuck():
  # Only in the fitted suit. End the covered skin just inside the binding,
  # where the leg and its trim turn together even through high flexion.
  import bmesh
  from piping import HEM
  objects=bpy.context.scene.objects
  for k in 'LR':
    thigh=objects['Leg '+k]
    edge=objects[thigh.name+' line']
    assert len(thigh.data.vertices)==len(edge.data.vertices)==68*129
    cut=[v.index for v in thigh.data.vertices
         if cast(v.co).y < HEM((v.index%68/68.+.25)%1.)[0]-9.7]
    for o in (thigh,edge):
      mesh=bmesh.new()
      mesh.from_mesh(o.data)
      mesh.verts.ensure_lookup_table()
      bmesh.ops.delete(mesh,geom=[mesh.verts[i] for i in cut],context='VERTS')
      mesh.to_mesh(o.data)
      mesh.free()
      o.data.update()
    print('TUCK',k,len(cut))


def install():
  tuck()
  layout=skeleton.plan()
  actor=layout.install(skeleton.NAME)
  objects=bpy.context.scene.objects
  for ob in objects:
    if ob.type!='MESH':
      continue
    src=objects[ob['outline']] if ob.get('outline') else ob
    rule=rigging(layout,src)
    paint(ob,actor,lambda v:rule(src.data.vertices[v.index]))
  print('BOUND',len(layout),'joints',len(objects)-1,'surfaces')
  return actor
