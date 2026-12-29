"""Open the first step from the outside lane. The front sole stays put at set."""
from math import sin,tau
from grid08 import BOTH,Rail,mix,gate,spot
from track_tools.puppet import Pose,point,rx,ry,rz
from guard08 import direct,exchange
from pad08 import plant,cycle
from snap08 import stream,trunk,Pace,MARCH


def front(pose,soles,k,j,x,d,pitch,flex):
  foot,tip=rx(pitch),rx(flex)
  ankle=soles[k].press(j*x,d,foot,tip)
  extra=plant(pose,k,j,ankle,foot,tip)
  if extra>.0002:print('REACH','stand',k,round(1000.*extra,2))


def idle(rig,soles,t):
  breath=sin(t*tau)
  pose=Pose(rig,point(-.008+.006*breath,.003,.918+.003*breath))
  pose.set('Pelvis',ry(1.6)@rz(-2.))
  pose.set('Core',rx(2.86-1.7*breath)@ry(-1.9))
  pose.set('Rib',rx(3.74-2.5*breath)@rz(3.56))
  pose.set('Neck',rx(1.6-breath))
  pose.set('Head',rz(-6.2*breath)@rx(.4+1.9*sin(tau*(t-.19))))
  for k,j in BOTH:
    front(pose,soles,k,j,.125,.117+j*.046,.0,.0)
    direct(pose,k,j,3.73+j*3.,-12.41-1.95*breath,15.4+j*.6,-12.68,.217+.021*breath)
  stream(pose,t,.033)
  return pose


def grid(rig,soles,t):
  take=gate(t,.284,.665)
  set_=gate(t,.635,.903)
  load=.591*take+.409*set_
  inhale=sin(tau*(t*1.6-.08))*(1.-load)
  look=spot(t-.245,.113)*(1.-load)
  pose=Pose(rig,point(.011+.011*load,.021+.042*load,.855-.134*load+.006*inhale))
  pose.set('Pelvis',rz(-5.63)@rx(5.8+6.66*load))
  pose.set('Core',rx(8.8+17.*load))
  pose.set('Rib',rz(4.2+7.85*load)@rx(10.1+27.1*load-2.2*inhale))
  pose.set('Neck',rz(-6.*look)@rx(5.9+19.92*load))
  pose.set('Head',rz(-18.9*look)@rx(6.42+14.7*take-10.9*set_))
  front(pose,soles,'L',1,.11,.278,2.6,2.4)
  front(pose,soles,'R',-1,.107,-.233,15.+31.4*load,4.3+5.26*load)
  direct(pose,'L',1,23.43+54.2*load,-39.5+32.79*load,19.7,-10.6,.43+.41*load)
  direct(pose,'R',-1,-2.56-25.64*load,-61.81-64.92*load,14.95,12.24,.52+.329*load)
  stream(pose,t,.043+.079*load,turn=-look)
  return pose


PUSH=Rail((.0,.721,.063),(.077,.718,.081),(.191,.771,.135),
          (.284,.867,.158),(.387,.892,.119),(.5,.856,.082),
          (.582,.845,.079),(.664,.881,.084),(.794,.903,.056),
          (.888,.893,.051),(1.,.873,.049))


def release(rig,soles):
  set_pose=grid(rig,soles,1.)
  # As in racePace, the first 0.5 cycles accelerate from rest. Map back
  # to integrated travel only once so the shoe rolls over the same mark.
  pace=Pace(MARCH,.361)
  feet={k:cycle(soles[k],j,MARCH,pace.u) for k,j in BOTH}
  def push(t):
    if t==0:return set_pose
    p=t if t>.5 else 2.*t*t
    z,d=PUSH(t)
    pose=Pose(rig,point(mix(.022,-.007,gate(t,.12,.5)),d,z))
    trunk(pose,p,pace)
    raise_up=gate(t,.037,.527)
    for name in ('Pelvis','Core','Rib','Neck','Head'):
      pose.set(name,set_pose.rotation(name).slerp(pose.rotation(name),raise_up))
    stream(pose,p,.122+.492*gate(t,.05,.613),gust=4.8*spot(t-.21,.133))
    for k,j in BOTH:
      phase=(p+(.5 if j<0 else .0))%1.
      ankle,foot,tip=feet[k](phase)
      if j<0 and t<.328:
        drive=gate(t,.046,.328)
        foot=set_pose.rotation('FootR').slerp(foot,drive)
        tip=set_pose.rotation('ToeR').slerp(tip,drive)
        start=soles[k].press(-.107,-.233-2.1*min(p,.025),foot,tip)
        ankle=start.lerp(ankle,drive)
      extra=plant(pose,k,j,ankle,foot,tip)
      if extra>.0002:print('REACH','launch',k,round(t,3),round(extra*1000.,2))
      exchange(pose,k,j,phase,.66,.46,.0,.0)
      hit=gate(t,.03,.219)
      if hit<1.:
        for part in rig.data.bones:
          if part.name.endswith(k) and part.name.startswith(
                  ('Clavicle','Arm','Elbow','Hand','Index','Middle','Ring','Little','Thumb')):
            pose.delta[part.name]=set_pose.rotation(part.name).slerp(pose.rotation(part.name),hit)
    return pose
  return push
