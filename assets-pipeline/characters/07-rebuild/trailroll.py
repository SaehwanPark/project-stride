"""Field stride across the marked trail soles.

The rig's ground plane is z=0. Iterate the actual tread vertices under the
two rotations. Ankle targets during support are derived from a planted ball.
"""
from dataclasses import dataclass
from math import sin,cos,pi
import numpy as np
from mathutils import Vector
from track_tools.puppet import point,rx,rz
from mountain import Stroke,LR,lerp,ease,FULL


class Sole:
  def __init__(self,scene,rig,k):
    ankle=rig.data.bones['Foot'+k].head_local
    toe=rig.data.bones['Toe'+k].head_local
    heel_points=[]
    toe_points=[]
    ball=[]
    for ob in scene.objects:
      if not ob.get('rubber') or ob.get('shoe')!=k:continue
      for v in ob.data.vertices:
        tip=0.
        for group in v.groups:
          name=ob.vertex_groups[group.group].name
          if name=='Toe'+k:tip=group.weight
          else:assert name=='Foot'+k,name
        local=(v.co-toe)*tip
        if ob.get('contact','').startswith('Ball') and ob['soleIndex']==v.index:
          ball.append(len(toe_points))
        heel_points.append(v.co-ankle-local)
        toe_points.append(local)
    assert len(ball)==2
    self.heel=np.array(heel_points,dtype='f')
    self.toe=np.array(toe_points,dtype='f')
    self.balls=ball

  def roll(self,orientation,tip):
    points=self.heel@np.asarray(orientation.to_matrix()).T+self.toe@np.asarray(tip.to_matrix()).T
    return Vector(points[self.balls].mean(axis=0)),.0012-float(points[:,2].min())


@dataclass(frozen=True)
class Line:
  reach:float
  travel:float
  wide:float
  speed:float
  pitch:float
  hill:float=.0
  duel:float=.0
  tired:float=.0
  braking:float=.0
  leap:float=.0


# Keep the race's AI stride length, contact fraction, lateral spacing and lead.
# See step-runner and foot-placement. The player's push and pressure arc differ.
def distance(length,speed,tilt,**kwargs):
  travel=min(.84,length*.16)
  return Line(.11+.5*travel,travel,.11,speed,tilt,**kwargs)


LOPE=distance(2.10,.0,8.8)
BASE=distance(3.25,.53,12.4)
FAST=distance(10.5/2.28,1.,15.6)
HILL=distance(9.52/2.231,.954,21.4,hill=1.)
LINES={
  'Easy':LOPE,'Level':BASE,'Race':FAST,'Climb':HILL,
  'ClearL':distance(4.44,.958,16.7,duel=1.),
  'ClearR':distance(4.44,.958,16.7,duel=-1.),
  'Jump':distance(3.72,.834,15.3,leap=1.),
  'Tired':distance(3.76,.693,14.3,tired=1.),
  'Brake':distance(2.72,.289,3.2,braking=1.)
}


# Phase from left landing at 0 to release at 16, on the authored 0–100 clock.
ROLL=Stroke((.0,2.1,1.2),(.031,-.18,-.11),(.069,4.11,3.2),
            (.11,22.,18.3),(.142,41.9,30.6),(.16,53.,36.1))


def contact(feet,k,j,way,ahead,pitch,flex,across=None):
  q=rx(pitch)@rz(-4.86*j)
  tip=q@rx(-flex)
  ball,height=feet[k].roll(q,tip)
  width=way.wide if across is None else across
  return point(width*j-ball.x,ahead+ball.y,height),q,tip


def flight(way,k,j,t,depart,arrive):
  pace=way.speed
  lift=.063*way.hill-.092*way.tired-.04*way.braking
  curve=Stroke(
    (.16,-depart.y,depart.z,53.,36.1),
    (.207,-depart.y-.112,depart.z+.081,61.4,27.7),
    (.309,-.437-.173*pace,.356+.138*pace,76.6+9.7*pace,7.18),
    (.431,-.377-.102*pace,.435+.199*pace+.37*lift,83.2+17.1*pace,1.1),
    (.54,-.233-.027*pace,.416+.273*pace+.67*lift,79.5+10.*pace,1.6),
    (.62,-.106,.387+.241*pace+.83*lift,63.8+7.*pace,1.97),
    (.731,.106+.037*pace,.31+.223*pace+lift,39.+3.21*pace,4.31),
    (.817,.217+.128*pace,.266+.116*pace+lift,17.7+2.6*pace,3.1),
    (.892,-arrive.y+.06+.043*pace,.217+.061*pace+.39*lift,-3.68,1.71),
    (.943,-arrive.y+.052+.029*pace,.192+.024*pace+.18*lift,-3.17,2.23),
    (.979,-arrive.y+.033+.009*pace,arrive.z+.021,1.84,2.75),
    (1.,-arrive.y,arrive.z,2.1,1.2))
  f,h,p,b=curve(t)
  flow=sin(pi*(t-.16)/.84)
  x=lerp(depart.x,arrive.x,(t-.16)/.84)+j*(.042-.011*pace)*flow
  q=rx(p)@rz(j*(-4.86+6.4*flow))
  return point(x,f,h),q,q@rx(-b)


def path(feet,way,k,j,t):
  if t<=.16:
    pitch,flex=ROLL(t)
    return contact(feet,k,j,way,way.reach-t*way.travel/.16,pitch,flex)
  leave=contact(feet,k,j,way,way.reach-way.travel,53.,36.1)[0]
  arrive=contact(feet,k,j,way,way.reach,2.1,1.2)[0]
  return flight(way,k,j,t,leave,arrive)


def step(pose,feet,k,j,frame,foot):
  goal,angle,toe=foot
  heel,h=feet[k].roll(angle,toe)
  goal.z=max(h,goal.z)
  miss=pose.bend('Thigh'+k,'Shin'+k,goal,point(j*.021,1.,.0))
  pose.set('Foot'+k,angle)
  pose.set('Toe'+k,toe)
  pose.reach=max(pose.reach,miss)
  pose.low[k]=pose.origin('Foot'+k).z-h+.0012


def legs(pose,feet,way,t):
  for k,j in LR:
    phase=(t+(.5 if j<0 else 0.))%1.
    goal,q,b=path(feet,way,k,j,phase)
    tuck=way.leap*(.70+.3*cos(FULL*phase))
    goal.z+=.184*tuck
    goal.y+=.116*tuck
    step(pose,feet,k,j,phase,(goal,rx(tuck*18.)@q,rx(tuck*18.)@b))
