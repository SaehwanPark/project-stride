"""Transport Blender rest matrices and sampled local Actions into Y-up glTF."""
from collections import defaultdict
import numpy as np
from mathutils import Matrix,Quaternion,Vector

C=Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))
BACK=C.transposed()


def rotation(q):
  return (q.x,q.z,-q.y,q.w)


def vector(p):
  return (p.x,p.z,-p.y)


def joints(dst,armature):
  nodes=dst.json['nodes']
  bones=list(armature.data.bones)
  ids={b.name:i for i,b in enumerate(bones)}
  inverse=[]
  for b in bones:
    world=C @ b.matrix_local @ BACK
    inverse.append(np.asarray(world.inverted()).T.ravel())
    bind=local(b)
    nodes.append({'name':b.name,'translation':vector(bind.translation),
                  'rotation':rotation(bind.to_quaternion())})
  for i,b in enumerate(bones):
    parent=ids[b.parent.name]+1 if b.parent else 0
    nodes[parent].setdefault('children',[]).append(i+1)
  dst.json['skins']=[{'name':armature.name,'inverseBindMatrices':dst.stream(inverse,16),
                      'joints':list(range(1,len(bones)+1)),'skeleton':0}]
  return ids


def local(bone):
  if not bone.parent:
    return bone.matrix_local.copy()
  return bone.parent.matrix_local.inverted() @ bone.matrix_local


def curves(action):
  bag=action.layers[0].strips[0].channelbags[0]
  by_path=defaultdict(dict)
  for curve in bag.fcurves:
    by_path[curve.data_path][curve.array_index]=curve
  return by_path


def actions(dst,rig,takes):
  for take in takes:
    start,stop=map(int,take.frame_range)
    frames=range(start,stop+1)
    out=dst.animation(take.name,float(take['seconds']),len(frames))
    table=curves(take)
    for i,b in enumerate(rig.data.bones):
      bind=local(b)
      origin=bind.to_quaternion()
      pb=rig.pose.bones[b.name]
      pos=table[pb.path_from_id('location')]
      if pos:
        rows=[vector(bind @ Vector(tuple(pos[j].evaluate(t) for j in range(3)))) for t in frames]
        out(i+1,'translation',rows)
      turns=table[pb.path_from_id('rotation_quaternion')]
      if not turns:
        continue
      track=[]
      prev=None
      for t in frames:
        q=Quaternion(tuple(turns[j].evaluate(t) for j in range(4)))
        q=(origin @ q).normalized()
        if prev and q.dot(prev)<0:
          q.negate()
        track.append(rotation(q))
        prev=q
      if take['loop']:
        assert abs(np.dot(track[0],track[-1]))>.99999,(b.name,take.name)
      out(i+1,'rotation',track)
    print('CLIP',take.name,len(frames),round(float(take['seconds']),4))


def expressions(dst,targets,name,seconds,size=101):
  out=dst.animation(name,seconds,size)
  for node,keys in targets:
    samples=np.zeros((size,len(keys)),dtype='f')
    for i,c in enumerate(keys.values()):
      if c:
        samples[:,i]=[min(1,max(0,c.evaluate(t))) for t in range(size)]
    if samples.any():
      out(node,'weights',samples)
