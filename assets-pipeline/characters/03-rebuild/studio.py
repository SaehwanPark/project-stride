"""Plain orthographic proofs from the actual surfaces. Sources are saved before reviewing."""
from math import pi,radians
from pathlib import Path
import bpy
from mathutils import Matrix
from drafting import UNIT,linear,pigment,world


def save(dst,separate):
  scene=bpy.context.scene
  bpy.context.preferences.filepaths.save_version=0
  if separate:
    folder=dst.parent/dst.stem
    folder.mkdir(exist_ok=True)
    for group in tuple(scene.collection.children):
      src=bpy.data.scenes.new(group.name)
      src.view_settings.view_transform='Standard'
      src.collection.children.link(group)
      path=folder/(group.name.split()[0]+'.blend')
      bpy.data.libraries.write(str(path),{src},fake_user=True,compress=True)
      print('ARCHIVED',path)
      bpy.data.scenes.remove(src)
  bpy.ops.wm.save_as_mainfile(filepath=str(dst),compress=True)


def arrange(objects,columns,cell,height,center,angles,unit=UNIT):
  """Place display instances. Originals retain their own coordinate axes."""
  locations=[]
  origin=Matrix.Translation(-world(center))
  rows=(len(angles)+columns-1)//columns
  for i,angle in enumerate(angles):
    place=((i%columns-.5*(columns-1))*cell*unit,0,(.5*(rows-1)-i//columns)*height*unit)
    orient=Matrix.Rotation(radians(-angle),4,'Z')
    locations.append(Matrix.Translation(place)@orient@origin)
  scene=bpy.context.scene
  for obj in objects:
    for mat in locations:
      twin=obj.copy()
      scene.collection.objects.link(twin)
      twin.matrix_world=mat@obj.matrix_world
    obj.hide_render=True
  return rows


def print_page(dst,angles,center,width,height,px,columns=0,clay=False):
  group=list(bpy.context.scene.objects)
  if clay:
    neutral=pigment('#F4F1EA','#A79F99')
    for ob in group:
      if ob.type=='MESH' and not ob.get('ink'):
        for slot in ob.material_slots:
          slot.link='OBJECT'
          slot.material=neutral
  n=columns or len(angles)
  rows=arrange(group,n,width,height,center,angles)
  render(dst,n*px,round(px*height/width)*rows,width*n*UNIT)


def render(dst,w,h,span):
  scene=bpy.context.scene
  camera=bpy.data.cameras.new('Print')
  camera.type='ORTHO'
  camera.ortho_scale=max(span,span*h/w)
  obj=bpy.data.objects.new('Review',camera)
  scene.collection.objects.link(obj)
  obj.rotation_euler=(pi/2,0,0)
  obj.location=(0,-6,0)
  scene.camera=obj
  scene.world=bpy.data.worlds.new('Paper')
  scene.world.use_nodes=True
  scene.world.node_tree.nodes.get('Background').inputs[0].default_value=linear('#eff1f5')
  scene.render.engine='CYCLES'
  scene.cycles.samples=5
  scene.cycles.max_bounces=0
  scene.cycles.transparent_max_bounces=24
  scene.cycles.use_denoising=False
  scene.render.resolution_x=w
  scene.render.resolution_y=h
  scene.render.resolution_percentage=100
  scene.render.image_settings.file_format='PNG'
  scene.render.image_settings.color_mode='RGB'
  scene.render.filepath=str(dst)
  scene.view_settings.view_transform='Standard'
  bpy.ops.render.render(write_still=True)


def proof(folder,stage,opts,**layout):
  folder.mkdir(parents=True,exist_ok=True)
  save(folder/(stage+'.blend'),'parts' in opts)
  print_page(folder/(stage+'.png'),clay='clay' in opts,**layout)
