"""S128. World departures and pressure arcs on Ren's actual rubber.

Positions are in metres. Pitch is toe-down. The MTP flexes in the opposite
direction while the heel rises. All keys are in place on a moving road.
"""
from dataclasses import dataclass
import numpy as np
from mathutils import Vector
from track_tools.puppet import point,rx,rz,Z
from track_tools.bind import ramp
from draft import chart


class Outsole:
  def __init__(self,rig,objects,k):
    foot=rig.data.bones['Foot'+k].head_local
    toe=rig.data.bones['Toe'+k].head_local
    points=[]
    anchors=[]
    for ob in objects:
      if not ob.get('rubber') or not ob['part'].split()[0].endswith(k):
        continue
      if ob.get('contact','').startswith('Ball'):
        anchors.append(len(points)+ob['soleIndex'])
      points.extend(v.co.copy() for v in ob.data.vertices)
    assert len(anchors)==2
    w=np.array([ramp(chart(p)[2],32.51,61.72) for p in points])[:,None]
    self.flex=(np.array(points)-np.array(toe))*w
    self.solid=(np.array(points)-np.array(foot))-self.flex
    self.base=Vector(self.solid[anchors].mean(axis=0))
    self.ball=Vector(self.flex[anchors].mean(axis=0))

  def place(self,rot,tip):
    heel=np.array(rot.to_matrix())
    front=np.array(tip.to_matrix())
    low=min(self.solid@heel[2]+self.flex@front[2])
    at=rot@self.base+tip@self.ball
    at.z=low
    return at


@dataclass(frozen=True)
class Foot:
  along: float
  air: float
  pitch: float
  flex: float=0
  outside: float=.11
  turnout: float=0


def leg(pose,k,j,pad,position,bank=0):
  f=position
  foot='Foot'+k
  rot=rz(j*f.turnout)@rx(f.pitch)
  tip=rot@rx(-f.flex)
  shift=pad.place(rot,tip)
  ankle=point(j*f.outside,f.along,f.air)-shift
  forward=point(j*.037+bank*.57,1,0)
  excess=pose.bend('Thigh'+k,'Shin'+k,ankle,forward)
  pose.set(foot,rot)
  pose.set('Toe'+k,tip)
  return excess
