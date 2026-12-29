"""Fix selected poses from the saved Sora armature on the same strip of road."""
from math import radians
from mathutils import Matrix
from mathutils.bvhtree import BVHTree
import bpy
from tracing import UNIT
from table import expose


def sample(graph,objects):
  return {o:bpy.data.meshes.new_from_object(o.evaluated_get(graph),depsgraph=graph)
          for o in objects}


def measure(frame,pieces):
  floor={'R':1.,'L':1.}
  palms={'R':[],'L':[]}
  hands={'R':[],'L':[]}
  thighs=[]
  for ob,m in pieces.items():
    if ob.get('outline'):
      continue
    if ob.get('rubber'):
      k=ob['shoe']
      floor[k]=min(floor[k],min(v.co.z for v in m.vertices))
    if ob.get('palm'):
      palms[ob['palm']].extend(v.co.copy() for v in m.vertices)
      hands[ob['palm']].append(BVHTree.FromPolygons(
        [v.co for v in m.vertices],[p.vertices[:] for p in m.polygons]))
    if ob.get('leg') or ob.get('pants'):
      thighs.append(BVHTree.FromPolygons([v.co for v in m.vertices],[p.vertices[:] for p in m.polygons]))
  gaps={}
  for k,hand in palms.items():
    gaps[k]=min(min(tree.find_nearest(p)[3] for tree in thighs) for p in hand[::6])
    if gaps[k]<.023:
      hits=sum(1 for a in hands[k] for b in thighs if a.overlap(b))
      print('PALM',frame,k,round(min(abs(v.x) for v in hand),3),
            round(max(abs(v.x) for v in hand),3),'intersections',hits)
  print('POSE',frame,'floorLR handGapLR mm',*(round(v*1000,2)
    for arr in (floor,gaps) for v in (arr['L'],arr['R'])))


def line(file,actor,picks,cols=4,px=284,window=(1.63,1.95),focus=(0.,-.08,.917),check=False):
  scene=bpy.context.scene
  rows=(len(picks)+cols-1)//cols
  actors=[o for o in scene.objects if o.type=='MESH']
  width,height=window
  for i,pose in enumerate(picks):
    frame,yaw=pose
    frame()
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    pieces=sample(graph,actors)
    if check:
      measure(i,pieces)
    center=((i%cols+.5-cols/2)*width,0.,(rows/2-.5-i//cols)*height)
    aim=Matrix.Rotation(radians(-yaw),4,'Z')
    plate=Matrix.Translation(center)@aim@Matrix.Translation(tuple(-v for v in focus))
    for o,m in pieces.items():
      frozen=bpy.data.objects.new('Stop',m)
      scene.collection.objects.link(frozen)
      frozen.matrix_world=plate
  for o in actors:
    o.hide_render=True
  expose(file,cols*px,round(rows*px*height/width),width*cols,height*rows)


def contact_issue():
  graph=bpy.context.evaluated_depsgraph_get()
  belt=bpy.context.scene.objects['Lemon']
  def tree(o):
    return BVHTree.FromObject(o,graph)
  waist=tree(belt)
  from tracing import cast
  for o in bpy.context.scene.objects:
    if o.get('pants') or o.get('leg'):
      ids=tree(o).overlap(waist)
      if not ids:
        continue
      for obj,index in [(o,0),(belt,1)]:
        vv=[cast(obj.data.polygons[p[index]].center) for p in ids]
        print('BREACH',obj.name,len(ids),[(round(min(a),2),round(max(a),2)) for a in zip(*vv)])
