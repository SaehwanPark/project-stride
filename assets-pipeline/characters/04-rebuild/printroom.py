"""Save independent Blender scenes before making temporary contact prints."""
from math import pi,radians
from pathlib import Path
import bpy
from mathutils import Matrix
from draft import ROOT,U,point


def save(path,library=True):
  path=Path(path)
  path.parent.mkdir(exist_ok=True,parents=True)
  assert not path.exists(),path
  if library:
    for coll in list(bpy.context.scene.collection.children):
      assert coll.name.startswith('04'),coll.name
      scene=bpy.data.scenes.new(coll.name)
      scene.unit_settings.system='METRIC'
      scene.collection.children.link(coll)
      folder=path.parent/path.stem
      folder.mkdir(exist_ok=True)
      output=folder/(coll.name.split()[0]+'.blend')
      assert not output.exists(),output
      bpy.data.libraries.write(str(output),{scene},compress=True)
      print('ARCHIVED',output)
      bpy.data.scenes.remove(scene)
  bpy.ops.wm.save_as_mainfile(filepath=str(path.resolve()),compress=True)


def pull(blend,omit=()):
  with bpy.data.libraries.load(str(ROOT/(blend+'.blend')),link=False) as (src,dst):
    dst.collections=[n for n in src.collections if n.startswith('04') and n.split()[0] not in omit]
  for coll in dst.collections:
    bpy.context.scene.collection.children.link(coll)


def expose(path,w,h,extent):
  scene=bpy.context.scene
  camera=bpy.data.cameras.new('Orthographic')
  cam=bpy.data.objects.new('Proof',camera)
  scene.collection.objects.link(cam)
  camera.type='ORTHO'
  camera.ortho_scale=extent
  cam.location=(0,-8,0)
  cam.rotation_euler=(pi/2,0,0)
  scene.camera=cam
  bg=bpy.data.worlds.new('Porcelain')
  bg.use_nodes=True
  bg.node_tree.nodes.get('Background').inputs['Color'].default_value=(.825,.849,.894,1)
  scene.world=bg
  scene.render.engine='CYCLES'
  scene.cycles.samples=4
  scene.cycles.use_denoising=False
  scene.cycles.transparent_max_bounces=36
  scene.cycles.max_bounces=1
  scene.view_settings.view_transform='Standard'
  scene.render.resolution_percentage=100
  scene.render.resolution_x=w
  scene.render.resolution_y=h
  scene.render.image_settings.file_format='PNG'
  scene.render.filepath=str(path)
  bpy.ops.render.render(write_still=True)


def mount(objects,position,angle,centre,tilt=0):
  orient=Matrix.Rotation(-radians(angle),4,'Z') @ Matrix.Rotation(radians(tilt),4,'X')
  move=Matrix.Translation(position) @ orient @ Matrix.Translation(-point(centre))
  for ob in objects:
    twin=ob.copy()
    bpy.context.scene.collection.objects.link(twin)
    twin.matrix_world=move @ ob.matrix_world
    twin.hide_render=False


def plate(path,centre,w,h,degrees,px,cols=None,tilt=0):
  scene=bpy.context.scene
  source=tuple(o for o in scene.objects if o.type=='MESH' and not o.hide_render)
  nx=cols or len(degrees)
  ny=(len(degrees)+nx-1)//nx
  for i,a in enumerate(degrees):
    shift=(U*w*(i%nx+.5-.5*nx),0,U*h*(.5*ny-.5-i//nx))
    mount(source,shift,a,centre,tilt)
  for ob in source:
    ob.hide_render=True
  expose(path,px*nx,round(px*h/w*ny),max(nx*w,ny*h)*U)
