"""Roll a loaded foot around Aki's two actual forefoot pads in the race frame."""
import bpy
import numpy as np
from mathutils import Vector
from grid08 import BOTH,Rail,mix,gate
from track_tools.puppet import point,rx,rz


class Sole:
  def __init__(self,rig,k):
    ankle=rig.data.bones['Foot'+k].head_local
    toe=rig.data.bones['Toe'+k].head_local
    pads=[]
    fixed=[]
    loose=[]
    for ob in bpy.context.scene.objects:
      if not ob.get('rubber') or ob['shoe']!=k:continue
      index=ob.vertex_groups.get('Toe'+k)
      if ob.get('contact','').startswith('Ball'):
        pads.append(len(fixed)+ob['soleIndex'])
      for v in ob.data.vertices:
        fraction=next((s.weight for s in v.groups if index and s.group==index.index),.0)
        offset=(v.co-toe)*fraction
        fixed.append(v.co-ankle-offset)
        loose.append(offset)
    assert len(pads)==2
    self.a,self.b=np.array(fixed),np.array(loose)
    self.p=Vector(self.a[pads].mean(axis=0))
    self.q=Vector(self.b[pads].mean(axis=0))

  def depth(self,foot,tip):
    a,b=np.array(foot.to_matrix()[2]),np.array(tip.to_matrix()[2])
    return .0012-float(np.min(self.a@a+self.b@b))

  def press(self,x,d,foot,tip):
    anchor=point(x,d,.0)-(foot@self.p+tip@self.q)
    anchor.z=self.depth(foot,tip)
    return anchor


def shoes(rig):
  return {k:Sole(rig,k) for k,j in BOTH}


def plant(pose,k,j,ankle,foot,tip,outer=.044):
  extra=pose.bend('Thigh'+k,'Shin'+k,ankle,point(j*outer,1.,.103))
  pose.set('Foot'+k,foot)
  pose.set('Toe'+k,tip)
  return extra


# Lead, compression, peel and the toe hinge folding flat at release.
PITCH=Rail((0.,8.2,5.4),(.053,3.8,2.),(.098,10.6,2.6),(.131,21.6,4.1),(.16,39.6,8.))
SLOW=Rail((0.,2.6,2.4),(.06,1.,.44),(.102,5.,1.4),(.131,13.,2.1),(.16,31.,6.8))


def loaded(sole,j,t,stride,u):
  angle,flex=[mix(a,b,u) for a,b in zip(SLOW(t),PITCH(t))]
  foot,tip=rx(angle),rx(flex)
  mark=sole.press(j*.11,.11+stride*(.08-t),foot,tip)
  return mark,foot,tip


def flight(sole,j,stride,u):
  # Distinct recovery at the ankle. Wait until late knee extension before
  # opening the toe. Start sweeping back while the sole is still in the air.
  start=loaded(sole,j,.16,stride,u)[0]
  stop=loaded(sole,j,.0,stride,u)[0]
  def key(t,d,z,p,h):
    return t,d,z,p,h
  def edge(t,ankle):
    return key(t,-ankle.y,ankle.z,*[mix(a,b,u) for a,b in zip(SLOW(t),PITCH(t))])
  return Rail(edge(.16,start),
    key(.204,-.159-.208*u,.223+.055*u,52.+22.*u,36.+24.*u),
    key(.277,-.298-.242*u,.29+.144*u,64.+57.*u,62.+51.*u),
    key(.367,-.321-.213*u,.356+.26*u,68.+68.*u,70.+68.*u),
    key(.482,-.246-.047*u,.376+.244*u,55.+65.*u,55.+66.*u),
    key(.602,-.068+.081*u,.335+.205*u,42.+34.*u,42.+34.*u),
    key(.714,.094+.154*u,.272+.191*u,26.+10.*u,26.+10.*u),
    key(.809,.207+.209*u,.225+.127*u,11.+1.*u,11.+1.*u),
    key(.895,.259+.258*u,.182+.102*u,-1.2-3.*u,-1.2-3.*u),
    key(.943,.242+.249*u,.168+.062*u,.1+1.8*u,.1+1.8*u),
    key(.979,-stop.y+.032+.049*u,stop.z+.037,1.4+4.5*u,1.4+3.7*u),
    (1.,)+edge(.0,stop)[1:])


def cycle(sole,j,stride,u):
  follow=flight(sole,j,stride,u)
  def solve(t):
    if t<=.16:return loaded(sole,j,t,stride,u)
    d,z,p,h=follow(t)
    swing=gate(t,.16,.333)*gate(t,1.,.785)
    foot=rz(j*swing*3.8)@rx(p)
    tip=rz(j*swing*3.8)@rx(h)
    ankle=point(j*(.094054+.015*swing),d,max(z,sole.depth(foot,tip)))
    return ankle,foot,tip
  return solve
