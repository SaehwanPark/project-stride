"""Additional authored torso and arm phrases. Keep the two original foot clocks."""
from dataclasses import replace
from atelier import rail
from pace import SHORT,TEMPO
from pitch import RACE,cycle
from strike import Arm,Axis,Boot,plant

# Sway, pitch, aim, lift, upper arm, forearm offsets across one stride.
# Each direction has its own key spacing relative to the contact and recovery.
KICK = [
 (0,0,4.5,2,1,-4,-6),(8,.5,5.2,2.3,1.2,0,-4),
 (16,1.1,4,1,2,2.5,1),(25,1.4,3.5,.3,2.5,2.8,1),
 (40,.3,4.1,1,2,1,1),(50,0,4.5,2,1.2,3,3),
 (62,-1,4.8,1.6,.8,-3,-3),(73,-1.2,3.8,.4,.3,-3,-6.5),
 (82,-.6,4.2,1,.1,-2.4,-7.4),(100,0,4.5,2,1,-4,-6)]
WEARY = [
 (0,1.4,5,8.2,-2,7,10),(9,2.6,7,11,-2.6,-2,-5),
 (20,-.9,6,8,-1.8,-8,-14),(32,-2.8,4,5.5,-1.5,-9,-16),
 (42,-2.2,4.4,6,-1,-8,-11),(50,-1.6,5.6,8.1,-2,-5,-10),
 (61,-.3,6.8,10.7,-2.4,5,4),(73,1.2,5.9,7,-2,11,15),
 (89,2.7,4.2,6,-1,10,13),(100,1.4,5,8.2,-2,7,10)]
SLOW = [
 (0,.5,-9,-1,-1,8,3),(8,.7,-8,-.6,-1,-3,-9),
 (17,-.6,-7,-1.2,-1,-9,-14),(33,-1,-8.5,-2,-1,-10,-16),
 (50,-.6,-9,-2,-1,-7,-15),(58,.5,-8,-1.1,-1,2,-7),
 (72,.8,-8.5,-.8,-1,11,4),(86,1,-9,-1,-1,13,7),(100,.5,-9,-1,-1,8,3)]


def variation(rows,notes):
  def shift(t,hand):
    _,_,_,lift,drive,fore=rail(notes,t)
    return replace(hand,lift=hand.lift+lift,drive=hand.drive+drive,
                   fore=hand.fore+fore,palm=hand.palm+fore,
                   grip=hand.grip+(0.09 if notes==KICK else -.14))
  out=[]
  for t,k,left,right,a,b in cycle(rows):
    roll,pitch,look,*_=rail(notes,t)
    axis=replace(k,lean=roll,pitch=k.pitch+pitch,gaze=k.gaze+look)
    out.append((t,axis,shift(t,left),shift((t+50)%100,right),a,b))
  return out


def guard(sign):
  # Close the arm beside the opponent, opening the opposite elbow for balance.
  def draw_in(hand,direction):
    return replace(hand,out=hand.out-direction*3.2,cross=hand.cross-2.1*direction,
                   lift=hand.lift+direction*2.4,fore=hand.fore+direction*2.5)
  return [(t,replace(k,look=sign*15,twist=k.twist+sign*3.5,lean=-sign*2.4,
                     gaze=k.gaze+1.1),
           draw_in(l,sign),draw_in(r,-sign),a,b)
          for t,k,l,r,a,b in cycle(RACE)]


def finish():
  keys=[]
  for t,h,dip,eyes,shoulder in [
      (0,.899,11,8,-2),(23,.897,14,10,-4),(55,.90,9,6,-1),
      (79,.902,7,4,1),(100,.899,11,8,-2)]:
    keys.append((t,Axis(.024,h,-2,3,dip,0,eyes),
                 Arm(-12,18,17,10,6,.18,shoulder),Arm(-9,24,23,11,7,.14,shoulder),
                 plant(.208,1,.119),plant(.04,.4,.122)))
  return keys


EXTRA={
  'Kick':(variation(RACE,KICK),4.43/10.5,True,1.18),
  'Winded':(variation(TEMPO,WEARY),1/2.1,True,.65),
  'Brake':(variation(SHORT,SLOW),1/1.7,True,.22),
  'InsideL':(guard(1),4.43/10.5,True,.9),
  'InsideR':(guard(-1),4.43/10.5,True,.9),
  'Recover':(finish(),1.8,True,.13),
}
