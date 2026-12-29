"""Weight fields in Aoi's S32 drawing plane, with separate rules for each seam."""
import bpy
from mathutils.geometry import intersect_point_line

from atelier import UNIT
from joints import SIDES
from palm import DIGITS
from track_tools.bind import blend, mix, paint, ramp


def follow(chain,v):
  code,points,root,bend=chain
  best,t=1e6,0
  for j,(a,b) in enumerate(zip(points,points[1:])):
    _,k=intersect_point_line(v,a,b)
    f=max(0,min(1,k))
    d=(a.lerp(b,f)-v).length_squared
    if d<best:
      best,t=d,f+j
  root_join=mix('Head',code+'A',ramp(t,root-.73,root+.94))
  return blend(root_join,{code+'B':1},ramp(t,bend-.54,bend+.78))


def core(s,x,y,d):
  if y<174 and x<27:
    return mix('Head','Neck',ramp(y,120,148)) if y<149 else mix('Neck','Rib',ramp(y,152,179))
  if y<270:
    collar=ramp(x,24,65)*ramp(y,265,207)
    return mix('Rib','Collar'+s,collar)
  if y<332:
    return mix('Rib','Core',ramp(y,264,338))
  return mix('Core','Pelvis',ramp(y,335,403))


def arm(layout,s,x,y,d):
  if y>413:
    return layout.arc('Hand'+s,ramp(y+.22*(x-151),438,468))
  bend=y+.31*(x-111)-.08*(d-7)
  if bend>=304:
    return layout.arc('Radius'+s,ramp(bend,308,354))
  return layout.arc('Upper'+s,ramp(y+.39*(x-80),186,268))


def chest(layout,group,s,x,y,d):
  if group=='02F1':
    return arm(layout,s,x,y,d)
  spine=core(s,x,y,d)
  if group=='02A1':
    opening=64-2*ramp(y,214,244)+.09*max(0,y-263)
    strength=ramp(x,opening-3,opening+13) if y<295 else ramp(x,64,81)
    if strength:
      return blend(spine,arm(layout,s,x,y,d),strength)
  if group.startswith('02D') and y>=366:
    tail=mix('Hem'+s,('Fold' if d>=24 else 'Back')+s,ramp(abs(d-24),13,54))
    return blend(spine,tail,ramp(y,371,406)*ramp(x,0,18))
  return spine


def hand(group,s,y):
  if group=='02B1':
    return {'Hand'+s:1}
  name,rows=DIGITS[int(group[3])-2]
  for i,(j,k) in enumerate(((0,2),(2,4),(4,6))):
    a,b=rows[j][0],rows[k][0]
    if y<=b:
      parent='Hand' if i==0 else name+str(i)
      return mix(parent+s,name+str(i+1)+s,ramp(y,a,b))
  return {name+'3'+s:1}


def leg(layout,group,s,x,y,d):
  if group.startswith('02G') and group!='02G1':
    return mix('Foot'+s,'Toe'+s,ramp(d,59,87))
  if y>=828:
    return layout.arc('Foot'+s,ramp(y,859,904))
  if y>=576:
    return layout.arc('Shin'+s,ramp(y+.16*(x-66)-.05*(d-26),621,685))
  t=ramp(y,402,505)*ramp(x,0,18)
  if y>473:
    t+=ramp(y,473,495)*(ramp(y,402,505)-t)
  return layout.arc('Thigh'+s,t)


def rule(layout,chains,ob):
  group=ob['part'].split()[0]
  if ob.get('lock'):
    chain=chains[ob['lock']]
    return lambda vertex: follow(chain,vertex.co)
  if len(group)==3:
    return lambda _: {'Head':1}
  def sample(vertex):
    p=vertex.co
    side='L' if p.x>=0 else 'R'
    x,y,d=abs(p.x/UNIT),980-p.z/UNIT,-p.y/UNIT
    if group[2] in 'ADF':
      return chest(layout,group,side,x,y,d)
    if group[2]=='B':
      return hand(group,side,y)
    return leg(layout,group,side,x,y,d)
  return sample


def skin(armature,layout,chains):
  for ob in bpy.context.scene.objects:
    if ob.type=='MESH':
      paint(ob,armature,rule(layout,chains,ob))
  bpy.context.view_layer.update()
