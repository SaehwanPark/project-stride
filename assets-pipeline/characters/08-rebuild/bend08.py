"""Aki's skin. Each outline inherits the exact weights of its corresponding fill."""
import bpy
from track_tools.bind import paint,mix,blend
from grid08 import gate,paper,spot
from tips08 import FINGERS


def rigid(name):
  return {name:1.}


def hair(ob,x,t,d):
  group=ob.get('row08')
  k=ob.get('side08')
  if group=='rear':return mix('Head','Wing'+k,gate(t,52.,132.))
  if group=='temple':return mix('Head','Tip'+k,gate(t,74.,142.))
  if group=='down':return mix('Head','Nape',gate(t,86.,134.))
  if group=='front':return mix('Head','Fringe',gate(t,42.,84.))
  return rigid('Head')


def glove(ob,k,t):
  name=ob.get('digit08')
  if not name:return rigid('Hand'+k)
  joints=FINGERS[name]
  for i in (2,1,0):
    a=joints[i][1]
    reach=4.21 if i else 5.34
    if t>a-reach:
      prev='Hand' if i==0 else name+str(i)
      follow=name+str(i+1)
      return mix(prev+k,follow+k,gate(t,a-reach,a+reach))
  return rigid('Hand'+k)


def arm(ob,layout,x,t,d):
  k=ob['side08']
  if t<264.:
    under=gate(abs(x),91.,62.)*gate(t,232.,275.)
    amt=gate(t,190.,255.)*(1.-.156*under)
    arc=layout.arc('Arm'+k,amt)
    return blend(rigid('Rib'),arc,gate(t,177.,207.))
  if t<404.:
    y=t-.17*(abs(x)-105.5)
    return layout.arc('Elbow'+k,gate(y,304.,356.))
  if t<478.:
    return layout.arc('Hand'+k,gate(t,447.,478.))
  return glove(ob,k,t)


def leg(layout,k,x,t,d):
  if t<539.:
    fork=gate(abs(x),.0,26.41)
    return layout.arc('Thigh'+k,gate(t,383.,491.)*fork)
  if t<814.:
    return layout.arc('Shin'+k,gate(t,608.,696.))
  return layout.arc('Foot'+k,gate(t,879.,921.))


def uniform(layout,x,t,d):
  k='L' if x>0 else 'R'
  if t<237.:
    swing=gate(abs(x),46.,85.)*gate(t,172.,197.)*gate(t,242.,213.)
    return mix('Rib','Clavicle'+k,.71*swing)
  if t<334.:return mix('Rib','Core',gate(t,275.,334.))
  bottom=mix('Core','Pelvis',gate(t,334.,396.))
  if t<347.:return bottom
  follows=gate(t,381.,416.)*gate(abs(x),.0,32.)*gate(d,-28.,37.)*.56
  flap=gate(t,349.,396.)*gate(d,40.,-26.)*gate(abs(x),.0,31.)
  torso=blend(bottom,rigid('Vent'+k),flap*.88)
  return blend(torso,layout.arc('Thigh'+k,gate(t,383.,491.)),follows)


def weights(ob,v,layout):
  x,t,d=paper(v.co)
  region=ob['bundle08']
  part=ob['piece']
  if region=='face':return rigid('Head')
  if region=='hair':return hair(ob,x,t,d)
  if region=='shoe':
    k=ob['shoe']
    return mix('Foot'+k,'Toe'+k,gate(d,57.31,85.65))
  if part=='V':
    if t<143.:return mix('Head','Neck',gate(t,112.,143.))
    return mix('Neck','Rib',gate(t,143.,166.))
  if part[0] in ('G','X','Y') or part.startswith('J7') or part in ('J8','J9'):
    return arm(ob,layout,x,t,d)
  if part.startswith('J'):return uniform(layout,x,t,d)
  if part[0] in ('S','P','H'):
    k=ob.get('side08','L' if x>=0 else 'R')
    return leg(layout,k,x,t,d)
  raise KeyError(part)


def skin(layout,rig):
  bodies=[ob for ob in bpy.context.scene.objects if ob.type=='MESH']
  for ob in bodies:
    fill=bpy.data.objects[ob['original']] if 'original' in ob else ob
    paint(ob,rig,lambda v:weights(fill,fill.data.vertices[v.index],layout))
  print('BIND',len(bodies),'meshes',len(layout),'bones')
