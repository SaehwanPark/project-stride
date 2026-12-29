"""Archive the editable parts before laying out an orthographic contact sheet."""
from hashlib import sha256
from math import radians
from pathlib import Path
import bpy
from mathutils import Matrix
from mountain import ROOT,SCALE,xyz


def fresh(path):
  assert not path.exists(),path
  return str(path.resolve())


def archive(dest,stage,separate=False):
  scene=bpy.context.scene
  if separate:
    root=dest/stage
    root.mkdir()
    for c in scene.collection.children:
      path=root/(c.name.split()[0]+'.blend')
      assert c.name.startswith('07')
      scene1=bpy.data.scenes.new(c.name)
      scene1.unit_settings.system='METRIC'
      scene1.collection.children.link(c)
      bpy.data.libraries.write(fresh(path),{scene1},compress=True)
      bpy.data.scenes.remove(scene1)
      print('ARCHIVED',path)
  bpy.ops.wm.save_as_mainfile(filepath=fresh(dest/(stage+'.blend')),compress=True)


def confirm(index):
  for row in (ROOT/f's{index}.sha256').read_text().splitlines():
    key,filename=row.split(None,1)
    if filename.endswith('.blend'):
      assert sha256((ROOT/filename).read_bytes()).hexdigest()==key,filename


def include(stage,ignore=()):
  with bpy.data.libraries.load(str(ROOT/(stage+'.blend')),link=False) as (data,new):
    new.collections=[c for c in data.collections if c.startswith('07') and c.split()[0][2:] not in ignore]
  for coll in new.collections:
    bpy.context.scene.collection.children.link(coll)


def render(file,width,height,sx,sy):
  scene=bpy.context.scene
  camera=bpy.data.cameras.new('Proof')
  camera.type='ORTHO'
  camera.ortho_scale=max(sx,sy)
  view=bpy.data.objects.new('Lens',camera)
  view.location=(0.,-15.,0.)
  view.rotation_euler.x=radians(90.)
  scene.collection.objects.link(view)
  scene.camera=view
  world=bpy.data.worlds.new('Card')
  world.use_nodes=True
  world.node_tree.nodes['Background'].inputs[0].default_value=(.936,.938,.926,1.)
  scene.world=world
  scene.render.engine='CYCLES'
  scene.cycles.samples=6
  scene.cycles.max_bounces=1
  scene.cycles.transparent_max_bounces=52
  scene.cycles.use_denoising=False
  scene.render.resolution_x=width
  scene.render.resolution_y=height
  scene.render.resolution_percentage=100
  scene.view_settings.view_transform='Standard'
  scene.render.filepath=fresh(file)
  scene.render.image_settings.file_format='PNG'
  bpy.ops.render.render(write_still=True)


def board(file,views,center,area,px=340,cols=0):
  scene=bpy.context.scene
  source=[o for o in scene.objects if o.type=='MESH' and not o.hide_render]
  cols=cols or len(views)
  rows=(len(views)+cols-1)//cols
  w,h=area[0]*SCALE,area[1]*SCALE
  for i,angles in enumerate(views):
    yaw,tilt=angles if isinstance(angles,tuple) else (angles,0.)
    xy=Matrix.Translation(((i%cols+.5-cols*.5)*w,0.,(.5*rows-.5-i//cols)*h))
    turn=Matrix.Rotation(radians(tilt),4,'X')@Matrix.Rotation(-radians(yaw),4,'Z')
    frame=xy@turn@Matrix.Translation(-xyz(center))
    for ob in source:
      proof=ob.copy()
      scene.collection.objects.link(proof)
      proof.matrix_world=frame@ob.matrix_world
  for ob in source:ob.hide_render=True
  render(file,px*cols,round(px*rows*h/w),w*cols,h*rows)


def task(build):
  import sys
  path,*argv=sys.argv[sys.argv.index('--')+1:]
  build(Path(path),*argv)
