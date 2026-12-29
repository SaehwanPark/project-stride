"""Keep the source and the part files separate from the disposable proof setup."""
from pathlib import Path
from math import radians
import bpy
from mathutils import Matrix
from tracing import HOME,UNIT,loc


def record(directory,key,parts=False):
  final=Path(directory)/(key+'.blend')
  assert not final.exists()
  scene=bpy.context.scene
  if parts:
    archive=Path(directory)/key
    archive.mkdir()
    for coll in scene.collection.children:
      label=coll.name.split()[0]
      assert label.startswith('06')
      target=archive/(label+'.blend')
      assert not target.exists()
      sample=bpy.data.scenes.new(coll.name)
      sample.unit_settings.system='METRIC'
      sample.collection.children.link(coll)
      bpy.data.libraries.write(str(target),{sample},compress=True)
      bpy.data.scenes.remove(sample)
      print('ARCHIVED',target)
  bpy.ops.wm.save_as_mainfile(filepath=str(final.resolve()),compress=True)


def wear(file,skip=()):
  with bpy.data.libraries.load(str(HOME/(file+'.blend')),link=False) as (src,dst):
    dst.collections=[s for s in src.collections if s.startswith('06') and s.split()[0][2:] not in skip]
  for c in dst.collections:
    bpy.context.scene.collection.children.link(c)


def expose(target,sizex,sizey,width,height):
  scene=bpy.context.scene
  lens=bpy.data.cameras.new('Drawing')
  lens.type='ORTHO'
  lens.ortho_scale=max(width,height)
  eye=bpy.data.objects.new('Proof camera',lens)
  eye.location=(0,-11,0)
  eye.rotation_euler.x=radians(90)
  scene.collection.objects.link(eye)
  scene.camera=eye
  studio=bpy.data.worlds.new('Paper')
  studio.use_nodes=True
  studio.node_tree.nodes.get('Background').inputs[0].default_value=(.92,.924,.923,1.)
  scene.world=studio
  scene.render.engine='CYCLES'
  scene.cycles.samples=6
  scene.cycles.use_denoising=False
  scene.cycles.transparent_max_bounces=40
  scene.cycles.max_bounces=1
  scene.view_settings.view_transform='Standard'
  scene.render.resolution_percentage=100
  scene.render.resolution_x=sizex
  scene.render.resolution_y=sizey
  scene.render.image_settings.file_format='PNG'
  scene.render.filepath=str(target)
  bpy.ops.render.render(write_still=True)


def layout(key,centre,size,views,px=356,cols=None):
  scene=bpy.context.scene
  source=[o for o in scene.objects if o.type=='MESH' and not o.hide_render]
  cols=cols or len(views)
  rows=(len(views)+cols-1)//cols
  w,h=(k*UNIT for k in size)
  for i,angles in enumerate(views):
    yaw,pitch=angles if isinstance(angles,tuple) else (angles,0)
    aim=Matrix.Rotation(radians(pitch),4,'X')@Matrix.Rotation(-radians(yaw),4,'Z')
    place=((i%cols+.5-cols/2)*w,0,(rows/2-.5-i//cols)*h)
    plate=Matrix.Translation(place)@aim@Matrix.Translation(-loc(centre))
    for part in source:
      shown=part.copy()
      shown.matrix_world=plate@part.matrix_world
      scene.collection.objects.link(shown)
  for o in source:
    o.hide_render=True
  expose(key,cols*px,round(rows*px*h/w),cols*w,rows*h)
