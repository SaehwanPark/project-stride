"""Local rotation keys from an artist's world-space joint or end-effector targets."""
from math import radians,sqrt

from mathutils import Quaternion,Vector

X=Vector((1.,0.,0.))
Y=Vector((0.,1.,0.))
Z=Vector((0.,0.,1.))


def point(x,ahead,up):
  return Vector((x,-ahead,up))


def rx(a):
  return Quaternion(X,radians(a))


def ry(a):
  return Quaternion(Y,radians(a))


def rz(a):
  return Quaternion(Z,radians(a))


class Pose:
  def __init__(self,rig,root):
    self.rig=rig
    self.bones=rig.data.bones
    self.delta={}
    self.location={}
    self.root=root

  def origin(self,name):
    if name in self.location:
      return self.location[name]
    b=self.bones[name]
    if not b.parent:
      return self.root
    prev=b.parent.name
    return self.origin(prev) + self.rotation(prev) @ (b.head_local-b.parent.head_local)

  def rotation(self,name):
    if name in self.delta:
      return self.delta[name]
    b=self.bones[name]
    return self.rotation(b.parent.name) if b.parent else Quaternion()

  def set(self,name,q):
    b=self.bones[name]
    if b.get('arc'):
      chain=b['arc'].split(',')
      for i,part in enumerate(chain[1:-1],1):
        self.delta[part]=self.rotation(chain[0]).slerp(q,i/(len(chain)-1))
    self.delta[name]=q
    self.location[name]=self.origin(name)

  def rest(self,name):
    b=self.bones[name]
    return b.tail_local-b.head_local

  def line(self,name,orientation):
    rest=self.rest(name).normalized()
    self.set(name,orientation @ rest.rotation_difference(-Z))

  def bend(self,upper,lower,end,guide):
    start=self.origin(upper)
    vector=end-start
    d=vector.length
    axis=vector.normalized()
    a,b=self.rest(upper).length,self.rest(lower).length
    distance=min(a+b-.003,max(abs(a-b)+.003,d))
    x=(a*a-b*b+distance**2)/(2*distance)
    direction=(guide-axis*axis.dot(guide)).normalized()
    mid=axis*x + direction*sqrt(max(0,a*a-x*x))
    for n,part in [(upper,mid),(lower,axis*distance-mid)]:
      # Fix twist against the plane, including when the shank folds past 90 degrees.
      import math
      pitch=math.degrees(math.atan2(-part.y,-part.z))
      yaw=math.degrees(math.asin(-part.x/part.length))
      self.line(n,rx(-pitch) @ ry(yaw))
    return max(0,d-distance)

  def local(self,name):
    b=self.bones[name]
    parent=self.rotation(b.parent.name) if b.parent else Quaternion()
    bind=b.matrix_local.to_quaternion()
    delta=parent.inverted() @ self.rotation(name)
    return (bind.inverted() @ delta @ bind).normalized()

  def write(self):
    for pb in self.rig.pose.bones:
      pb.rotation_mode='QUATERNION'
      pb.rotation_quaternion=self.local(pb.name)
      if not pb.parent:
        pb.location=pb.bone.matrix_local.to_quaternion().inverted() @ (self.root-pb.bone.head_local)
