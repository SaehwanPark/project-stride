"""Read Sora's own two flexing soles. Work from the ball pad back to the ankle."""
from mathutils import Vector
import bpy
import numpy as np
from tracing import BOTH
from track_tools.puppet import point,rx,rz


class Water:
  def __init__(self,actor,k):
    named=actor.data.bones
    ankle=named['Foot'+k].head_local
    pivot=named['Toe'+k].head_local
    all_points=[]
    flex=[]
    tags={}
    for shoe in bpy.context.scene.objects:
      if shoe.get('shoe')!=k or not shoe.get('rubber'):
        continue
      group=shoe.vertex_groups.get('Toe'+k)
      for v in shoe.data.vertices:
        factor=0.
        if group:
          factor=next((s.weight for s in v.groups if s.group==group.index),0.)
        if shoe.get('contact') and v.index==shoe['soleIndex']:
          tags[shoe['contact']]=len(all_points)
        all_points.append(v.co-ankle)
        flex.append((v.co-pivot)*factor)
    self.board=np.asarray(all_points)-np.asarray(flex)
    self.tip=np.asarray(flex)
    self.ids=[tags['Ball'+side+k] for side in ('Medial','Lateral')]

  def sole(self,foot,toe):
    return self.board@np.asarray(foot.to_matrix()).T+self.tip@np.asarray(toe.to_matrix()).T

  def brace(self,foot,toe,x,z,clearance=.0012):
    sole=self.sole(foot,toe)
    centre=sole[self.ids].mean(axis=0)
    return point(x-centre[0],z+centre[1],clearance-sole[:,2].min())


class Track:
  def __init__(self,actor):
    self.actor=actor
    self.feet={k:Water(actor,k) for k,_ in BOTH}

  def keep(self,pose,k,j,ankle,foot,toe,aim=.08):
    error=pose.bend('Thigh'+k,'Shin'+k,ankle,point(j*aim,1.,0.))
    pose.set('Foot'+k,foot)
    pose.set('Toe'+k,toe)
    if error>.001:
      print('REACH',k,round(error*1000,2),'mm')
    return error

  def land(self,pose,k,j,z,ankle_pitch,tip_pitch,width=.11,yaw=1.4,lift=.0012):
    forward=rz(j*yaw)
    foot=forward@rx(ankle_pitch)
    toe=forward@rx(tip_pitch)
    goal=self.feet[k].brace(foot,toe,j*width,z,lift)
    return self.keep(pose,k,j,goal,foot,toe)

  def rise(self,pose,k,j,z,h,pitch,tip,width=.106,yaw=1.94):
    forward=rz(j*yaw)
    foot,flex=forward@rx(pitch),forward@rx(tip)
    # Clear the outside stud as well as the marked ball at either end of flight.
    low=self.feet[k].sole(foot,flex)[:,2].min()
    height=max(h,.0012-low)
    if height-h>.0001:
      print('UNDER',k,round(h,4),round(height-h,5))
    return self.keep(pose,k,j,point(j*width,z,height),foot,flex)
