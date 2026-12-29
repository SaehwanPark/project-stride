"""Write each component in its own editable scene before making the proof."""
from pathlib import Path
from math import radians,pi
import bpy
from mathutils import Matrix,Vector
from marks import HERE,UNIT,world


def keep(folder,file,individual=False):
  dest=folder/(file+'.blend')
  assert not dest.exists(),dest
  if individual:
    part_dir=folder/file
    part_dir.mkdir(exist_ok=False)
    for coll in bpy.context.scene.collection.children:
      assert coll.name.startswith('05')
      temp=bpy.data.scenes.new(coll.name)
      temp.unit_settings.system='METRIC'
      temp.collection.children.link(coll)
      part=part_dir/(coll.name.split()[0]+'.blend')
      assert not part.exists(),part
      bpy.data.libraries.write(str(part),{temp},compress=True)
      print('ARCHIVED',part)
      bpy.data.scenes.remove(temp)
  bpy.ops.wm.save_as_mainfile(filepath=str(dest.resolve()),compress=True)


def retrieve(name,except_codes=()):
  with bpy.data.libraries.load(str(HERE/(name+'.blend')),link=False) as (src,dst):
    dst.collections=[c for c in src.collections if c.startswith('05') and c.split()[0][2:] not in except_codes]
  for c in dst.collections:
    bpy.context.scene.collection.children.link(c)


def print_image(dest,extent,size):
  ctx=bpy.context.scene
  view=bpy.data.cameras.new('Long lens')
  cam=bpy.data.objects.new('Printer',view)
  ctx.collection.objects.link(cam)
  ctx.camera=cam
  cam.location=(0,-9,0)
  cam.rotation_euler.x=.5*pi
  view.type='ORTHO'
  view.ortho_scale=extent
  ctx.world=bpy.data.worlds.new('Ivory')
  ctx.world.use_nodes=True
  ctx.world.node_tree.nodes.get('Background').inputs[0].default_value=(.887,.893,.899,1)
  ctx.render.engine='CYCLES'
  ctx.cycles.use_denoising=False
  ctx.cycles.samples=5
  ctx.cycles.max_bounces=1
  ctx.cycles.transparent_max_bounces=45
  ctx.view_settings.view_transform='Standard'
  ctx.render.resolution_x,ctx.render.resolution_y=size
  ctx.render.resolution_percentage=100
  ctx.render.image_settings.file_format='PNG'
  ctx.render.filepath=str(dest)
  bpy.ops.render.render(write_still=True)


def plate(dest,centre,width,height,views,pixels,cols=None):
  obs=[o for o in bpy.context.scene.objects if o.type=='MESH' and not o.hide_render]
  nx=cols or len(views)
  ny=(len(views)-1)//nx+1
  for i,view in enumerate(views):
    a,b=view if isinstance(view,tuple) else (view,0)
    offset=Vector((width*(i%nx-(nx-1)*.5),0,height*((ny-1)*.5-i//nx)))*UNIT
    turn=Matrix.Rotation(-radians(a),4,'Z')@Matrix.Rotation(radians(b),4,'X')
    matrix=Matrix.Translation(offset)@turn@Matrix.Translation(-world(centre))
    for ob in obs:
      twin=ob.copy()
      twin.matrix_world=matrix@ob.matrix_world
      bpy.context.scene.collection.objects.link(twin)
  for ob in obs:
    ob.hide_render=True
  print_image(dest,max(nx*width,ny*height)*UNIT,(nx*pixels,round(ny*pixels*height/width)))
