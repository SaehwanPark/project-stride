"""Kai's rest pivots from the fitted figure. All lengths come from the drawing."""
from pathlib import Path
from hashlib import sha256
import sys
import bpy
from mathutils import Vector
from marks import world,drawing,SIDES,ease,HERE,blend
from grip import FINGERS
sys.path.insert(0,str(HERE.parent))
from track_tools.bind import Layout,paint,mix,blend as combine

NAME='Kurosaki'


def reopen():
  digest,name=(HERE/'s136.sha256').read_text().splitlines()[0].split()
  source=HERE/name
  assert name=='kai.blend' and sha256(source.read_bytes()).hexdigest()==digest
  bpy.ops.wm.open_mainfile(filepath=str(source),load_ui=False)
  assert len(bpy.context.scene.objects)==800


def joints():
  layout=Layout()
  def span(name,a,b,parent='',steps=1):
    layout.add(name,world(a),world(b),parent,steps)
  span('Pelvis',(0,462,-3.1),(0,411,2))
  span('Core',(0,411,2),(0,326,7),'Pelvis')
  span('Rib',(0,326,7),(0,201,-1.19),'Core')
  span('Neck',(0,201,-1.19),(0,139,4.33),'Rib')
  span('Head',(0,139,4.33),(0,72,4.11),'Neck')
  span('Clasp',(0,65,-44),(0,59,-85),'Head')
  span('Crest',(0,59,-85),(0,89,-109),'Clasp')
  span('Fall',(0,89,-109),(0,152,-116),'Crest')
  for k,j in SIDES:
    def side(name,a,b,parent,n=1):
      def reflect(point):
        x,y,z=point
        return x*j,y,z
      span(name+k,reflect(a),reflect(b),parent,n)
    hip=(49.41,458.37,-2.69)
    knee=(77.28,666,-5.17)
    ankle=(106.52,927,-30.46)
    ball=(116.05,982,45.415)
    side('Thigh',hip,knee,'Pelvis',4)
    side('Shin',knee,ankle,'Thigh'+k,6)
    side('Foot',ankle,ball,'Shin'+k,3)
    side('Toe',ball,(119.28,982,81.13),'Foot'+k)
    shoulder=(87.41,231.15,-7.96)
    elbow=(124.21,350.37,-16.72)
    wrist=(171.91,477.14,2.49)
    side('Blade',(24.91,211.7,-6),shoulder,'Rib')
    side('Upper',shoulder,elbow,'Blade'+k,5)
    side('Fore',elbow,wrist,'Upper'+k,6)
    side('Hand',wrist,(181,525,3.6),'Fore'+k,3)
    for ray,marks in FINGERS.items():
      for i in range(3):
        parent=('Hand' if i==0 else ray+str(i))+k
        side(ray+str(i+1),marks[i][:3],marks[i+1][:3],parent)
    side('Strap',(24,213,-33),(4,247,-45),'Rib')
    side('Tail',(34,372,-9),(50,432,-39),'Core')
    side('Roll',(34,67,-82),(63,132,-93),'Crest')
    side('Button',(31.71,108,37.1),(32,125,30.31),'Head')
    side('Coil',(32,125,30.31),(35,145,23.84),'Button'+k)
    side('Spring',(35,145,23.84),(35,164,22.41),'Coil'+k)
    side('End',(35,164,22.41),(35,181,21.76),'Spring'+k)
  return layout


def rest():
  reopen()
  layout=joints()
  rig=layout.install(NAME)
  print('JOINTS',len(rig.data.bones))
  return rig,layout


def owner(o):
  return bpy.data.objects[o['ink']] if o.get('ink') else o


def tag(o):
  return o['part'].split()[0][2:]


def fixed(name):
  return {name:1.}


def hair_weights(o,x,y,z):
  if o.get('curl'):
    k=o['curl']
    for parent,next_,a,b in [('Head','Button',101,116),('Button'+k,'Coil',117,132),
                            ('Coil'+k,'Spring',135,153),('Spring'+k,'End',155,173)]:
      if y<b:
        return mix(parent,next_+k,ease(y,a,b))
    return fixed('End'+k)
  if 'plume' in o:
    # The reflection panels share the mass's exact spatial weights.
    side='L' if x>=0 else 'R'
    outside=ease(abs(x),18,69)
    tail=ease(y,71,139)
    top=mix('Clasp','Crest',ease(-z+abs(x)*.26,49,87))
    ends=mix('Fall','Roll'+side,outside)
    return combine(top,ends,tail)
  if o.name=='Bound root':
    return mix('Head','Clasp',ease(z,-49,-63))
  return fixed('Head')


def torso(o,x,y,z):
  shoulder='L' if x>0 else 'R'
  if y<299:
    if tag(o)=='V' and y<192:
      if y<167:
        return mix('Head','Neck',ease(y,133,168))
      return mix('Neck','Rib',ease(y,167,192))
    place=ease(abs(x),29,84)*ease(y,284,223)
    if o.get('sash'):
      k='R' if o['sash']<0 else 'L'
      centre=ease(y,201,224)*ease(y,277,239)
      return combine(mix('Rib','Blade'+shoulder,place),fixed('Strap'+k),.73*centre)
    return mix('Rib','Blade'+shoulder,place)
  if y<365:
    return mix('Rib','Core',ease(y,299,364))
  trunk=mix('Core','Pelvis',ease(y,365,423))
  hem=ease(y,380,447)*ease(abs(x),1,34)
  return combine(trunk,fixed('Tail'+shoulder),.85*hem)


def weight(layout,o,p):
  x,y,z=drawing(p)
  part=tag(o)
  if len(part)==1 and part<'V':
    return hair_weights(o,x,y,z)
  if o.get('arm') or o.get('hand'):
    k=o.get('arm') or o.get('hand')
    if 'ray' in o:
      ray=o['ray']
      axis=Vector((abs(x),y,z))
      before='Hand'+k
      for n in range(3):
        a=Vector(FINGERS[ray][n][:3])
        b=Vector(FINGERS[ray][n+1][:3])
        name=ray+str(n+1)+k
        delta=(axis-a).dot((b-a).normalized())
        width=6 if n==0 else 3.86
        if delta<=width:
          return mix(before,name,ease(delta,-width,width))
        before=name
      return fixed(before)
    if y<291:
      t=ease(y,204,276)+.174*ease(abs(x),88,116)
      return layout.arc('Upper'+k,t)
    if y<411:
      return layout.arc('Fore'+k,ease(y,313,390))
    return layout.arc('Hand'+k,ease(y,451,498))
  if o.get('shorts'):
    return fixed('Pelvis')
  if o.get('thigh'):
    k=o['thigh']
    crease=ease(abs(x),.2,46)
    take=ease(y,467,545)*crease
    return layout.arc('Thigh'+k,blend(ease(y,503,572),take,1))
  if o.get('leg'):
    k=o['leg']
    if y<764:
      return layout.arc('Shin'+k,ease(y,607,719))
    return layout.arc('Foot'+k,ease(y,892,947))
  if o.get('shoe'):
    k=o['shoe']
    if y<955 and not o.get('rubber') and z<15:
      f=ease(y,892,951)
      return layout.arc('Foot'+k,blend(ease(z,-21,15),f,1))
    return mix('Foot'+k,'Toe'+k,ease(z,32,58))
  assert part=='V' or o.get('jersey') or o.get('sash'),o.name
  return torso(o,x,y,z)


def skin():
  rig,layout=rest()
  for ob in list(bpy.context.scene.objects):
    if ob.type!='MESH':
      continue
    base=owner(ob)
    v=base.data.vertices
    paint(ob,rig,lambda vertex:weight(layout,base,v[vertex.index].co))
  print('SKIN',len(rig.children))
  return rig
