"""Yuzu, first full assembly. Load the accepted parts without altering the source files."""
from pathlib import Path
import re
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from mountain import begin,SCALE,drawing,ease
from porch import board,archive,confirm,include,task


def dress():
  for index in range(149,154):confirm(index)
  include('face')
  include('hair')
  include('body',['U','V','X'])
  include('kit')
  include('shoes')
  objects=bpy.context.scene.objects
  # Ear rim and crown rim are different parts. Keep their ink tied to their own source.
  for group in bpy.context.scene.collection.children:
    if group.name.split()[0][2:] in tuple('ABCDEFGHIJ'):continue
    for ob in list(group.objects):
      code=ob['seam']+' '
      label=re.sub(r'\.\d{3}$','',ob.name)
      if label!=ob.name:print('RENAME',ob.name,code+label)
      ob['cutName']=label
      ob.name=code+label
      assert ob.name==code+label
      if source:=ob.get('edgeOf'):ob['edgeOf']=code+source
  seams={ob['seam'] for ob in objects}
  for ob in objects:
    if source:=ob.get('edgeOf'):
      assert objects[source]['seam']==ob['seam'],ob.name
    assert ob.type=='MESH' and ob['seam'] not in ('U','V','X')
  marks={o['contact'] for o in objects if o.get('contact')}
  assert len(marks)==12
  print('ASSEMBLY',len(seams),'parts',len(objects),'objects',len(marks),'marks')


def lay_flat(ob):
  # The upper part of the double layer must still drape across both hips.
  # Only open out into two separate legs just above the inseam.
  from math import pi,cos
  from grades import HIPS
  from shorts import depth
  base=bpy.data.objects[ob.get('edgeOf',ob.name)]
  for point in ob.data.vertices:
    _,y,_=drawing(base.data.vertices[point.index].co)
    if not 410.<y<482.:continue
    outer=ob['seam']=='AH'
    count=88 if outer else 64
    s=(point.index%(count+1))/count
    a=pi*s
    b=pi*(s-.5)
    _,_,front,side,back=HIPS(y)
    thick=depth(s,y)[0] if outer else 0.
    reach=(front-side+thick if s<.5 else side-back+thick)
    old=cos(a+b*ease(y,410.,482.))
    new=cos(a+b*ease(y,451.,482.))
    point.co.y-=SCALE*reach*(new-old)
  ob.data.update()


def fit():
  import bmesh
  for ob in bpy.context.scene.objects:
    if ob['seam'] in ('QL','QR','SL','SR','R'):
      for point in ob.data.vertices:
        u,y,_=drawing(point.co)
        amount=ease(y,98.,181.)*SCALE
        point.co.x+=(7.2 if u>0 else -7.2)*amount
        point.co.z+=5.4*amount
        point.co.y-=4.25*amount
      ob.data.update()
    elif ob['seam'] in ('AH','AF'):lay_flat(ob)
    elif ob['seam']=='AC' and not ob.get('edgeOf'):
      # Cut the cap at the two boundaries of the woven tape.
      surface=bmesh.new()
      surface.from_mesh(ob.data)
      for f in (-17.6,4.12):
        bmesh.ops.bisect_plane(surface,geom=[*surface.verts,*surface.edges,*surface.faces],
           plane_co=(0.,-f*SCALE,0.),plane_no=(0.,1.,0.),dist=.000001)
      for face in surface.faces:
        u,y,f=drawing(face.calc_center_median())
        outside=y<205. or abs(u)>82.+(y-205.)*.176
        face.material_index=int(outside and -17.6<f<4.12)
      surface.to_mesh(ob.data)
      surface.free()


def clearance():
  from mathutils.bvhtree import BVHTree
  def tree(ob):
    mesh=ob.data
    return BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])
  shoulder={ob.name:tree(ob) for ob in bpy.context.scene.objects
            if ob.get('seam') in ('AA','AB','AC','AD','T') and not ob.get('edgeOf')}
  clashes=[]
  for ob in bpy.context.scene.objects:
    if ob.get('edgeOf') or ob.get('seam') not in ['QL','QR','SL','SR','R']:continue
    hair=tree(ob)
    for name,body in shoulder.items():
      if body.overlap(hair):clashes.append((ob.name,name))
  print('SHOULDER',clashes)


def build(path,stage):
  begin()
  dress()
  fit()
  clearance()
  file=path/(stage+'.png')
  if stage=='stance':
    archive(path,stage)
    board(file,[0.,36.,90.,180.,-136.],(0.,500.,-1.),(393.,1022.),px=353)
  elif stage=='smile':
    import sunny
    for ob in list(bpy.context.scene.objects):
      if ob['seam'] in tuple('ABCDEFGHIJ'):bpy.data.objects.remove(ob,do_unlink=True)
    sunny.make('face','smile')
    board(file,[0.,34.45,90.,-141.],(0.,128.,-8.),(241.,255.),px=363)
  elif stage=='back':
    for ob in bpy.context.scene.objects:
      if ob['seam'] in 'K L M N O P QL QR R SL SR'.split():ob.hide_render=True
    board(file,[180.,133.,-119.],(0.,508.,-4.),(394.,1014.),px=363)
  else:raise KeyError(stage)


if __name__=='__main__':task(build)
