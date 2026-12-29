"""Preserve an unposed source before arranging proof drawings."""
import sys
import bpy
from pathlib import Path
from math import radians
from mathutils import Matrix
from hashlib import sha256
from grid08 import BASE,PX,world


def prepare():
  bpy.ops.wm.read_factory_settings(use_empty=True)
  bpy.context.scene.unit_settings.system='METRIC'


def fresh(name):
  assert not name.exists(),name
  return str(name.resolve())


def store(out,label,parts=False):
  root=bpy.context.scene
  if parts:
    (out/label).mkdir()
    for item in root.collection.children:
      assert item.name.startswith('08')
      name=item.name.split()[0]
      file=out/label/(name+'.blend')
      sheet=bpy.data.scenes.new(item.name)
      sheet.unit_settings.system='METRIC'
      sheet.collection.children.link(item)
      bpy.data.libraries.write(fresh(file),{sheet},compress=True)
      print('ARCHIVED',file)
      bpy.data.scenes.remove(sheet)
  bpy.ops.wm.save_as_mainfile(filepath=fresh(out/(label+'.blend')),compress=True)


def verify(stage):
  for row in (BASE/f's{stage}.sha256').read_text().splitlines():
    sha,name=row.split(None,1)
    if name.endswith('.blend'):assert sha256((BASE/name).read_bytes()).hexdigest()==sha,name


def load(label,exclude=()):
  with bpy.data.libraries.load(str(BASE/(label+'.blend')),link=False) as (items,new):
    new.collections=[name for name in items.collections
      if name.startswith('08') and name.split()[0][2:] not in exclude]
  for c in new.collections:bpy.context.scene.collection.children.link(c)


def expose(file,w,h,width,height):
  s=bpy.context.scene
  cam=bpy.data.cameras.new('Orthographic')
  cam.type='ORTHO'
  cam.ortho_scale=max(width,height)
  obj=bpy.data.objects.new('Print',cam)
  obj.location=(0.,-18.,0.)
  obj.rotation_euler.x=radians(90.)
  s.collection.objects.link(obj)
  s.camera=obj
  s.world=bpy.data.worlds.new('Backdrop')
  s.world.color=(.961,.954,.952)
  s.world.use_nodes=True
  s.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.961,.954,.952,1.)
  s.render.engine='CYCLES'
  s.cycles.samples=7
  s.cycles.use_denoising=False
  s.cycles.transparent_max_bounces=62
  s.cycles.max_bounces=1
  s.render.resolution_x=w
  s.render.resolution_y=h
  s.render.resolution_percentage=100
  s.view_settings.view_transform='Standard'
  s.render.filepath=fresh(file)
  s.render.image_settings.file_format='PNG'
  bpy.ops.render.render(write_still=True)


def arrange(i,cols,rows,center,w,h,angle):
  yaw,pitch=angle if isinstance(angle,tuple) else (angle,.0)
  dx=(i%cols-(cols-1)*.5)*w
  dz=((rows-1)*.5-i//cols)*h
  move=Matrix.Translation((dx,.0,dz))
  turn=Matrix.Rotation(radians(pitch),4,'X')@Matrix.Rotation(-radians(yaw),4,'Z')
  return move@turn@Matrix.Translation(-world(center))


def page(file,angles,center,box,px=322,cols=0):
  scene=bpy.context.scene
  elements=[ob for ob in scene.objects if ob.type=='MESH' and not ob.hide_render]
  cols=cols or len(angles)
  rows=(len(angles)+cols-1)//cols
  w,h=box[0]*PX,box[1]*PX
  for i,angle in enumerate(angles):
    frame=arrange(i,cols,rows,center,w,h,angle)
    for ob in elements:
      panel=ob.copy()
      panel.matrix_world=frame@ob.matrix_world
      scene.collection.objects.link(panel)
  for ob in elements:ob.hide_render=True
  expose(file,cols*px,round(rows*px*h/w),cols*w,rows*h)


def entrypoint(work):
  out,*args=sys.argv[sys.argv.index('--')+1:]
  work(Path(out),*args)
