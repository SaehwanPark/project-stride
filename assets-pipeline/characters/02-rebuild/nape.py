"""Fine occipital points above the collar. Below the flipped outer bob."""
from lock import lock


def nape():
  group = '02L Nape'
  # x at crown, x at end, tip height, depth at tip, lean of the midsection.
  for i,(base,end,fall,z,bend) in enumerate([
      (-54,-55,216,-28,-13),(-44,-37,224,-35,-5),(-24,-20,219,-43,-7),
      (-3,0,233,-43,-4),(19,23,218,-40,2),(35,37,227,-36,6),(51,57,214,-23,12)
  ]):
    outward = base/58
    a = abs(outward)
    points = [
      (base*.7,129,-86+18*a,6,3,outward,0,-1),
      (base,157,-106+34*a,20,11,outward,.1,-1),
      (base+bend,185,-89+32*a,20-a*3,13,outward,.1,-1),
      (end+bend*.5,fall-15,z-19,12,9,outward,.12,-1),
      (end,fall,z,.28,.24,outward,.1,-1)]
    lock(group,'Fringe.'+str(i+1),points,'wine',width=.92,res=20)
  for sign in [-1,1]:
    pos = 'L' if sign > 0 else 'R'
    lock(group,'Ear.curl.'+pos,[
      (54*sign,105,-39,6,2,sign,0,-1),(77*sign,137,-34,19,14,sign,0,-.4),
      (83*sign,171,-27,16,12,sign,0,-.5),(82*sign,191,-22,8,7,sign,0,-.7),
      (68*sign,213,-13,.25,.35,sign,0,-1)],'wine',width=.96)


def curl():
  group = '02M Returns'
  for s in (-1,1):
    side = 'L' if s == 1 else 'R'
    lock(group,'Curl.inner.'+side,[
      (56*s,117,8,6,3,s,0,0),
      (81*s,135,-16,18,10,s,.2,0),
      (82*s,160,-38,19,14,s,0,-.6),
      (80*s,188,-54,12,10,s,.1,-1),
      (70*s,209,-67,.25,.18,s,0,-1)],'wine',width=.95)
    lock(group,'Curl.rear.'+side,[
      (42*s,116,-73,7,4,s,-.2,-1),
      (58*s,139,-107,24,17,s,0,-1),
      (65*s,157,-121,23,14,s,.1,-1),
      (72*s,179,-123,12,10,s,0,-1),
      (66*s,199,-112,.3,.22,s,0,-1)],'wine')
    lock(group,'Curl.outer.'+side,[
      (60*s,91,-4,5,4,s,0,-.1),
      (83*s,116,-35,23,14,s,0,-.6),
      (98*s,147,-72,23,13,s,-.2,-1),
      (108*s,181,-89,14,7,s,0,-1),
      ((86 if s == 1 else 95)*s,219,-85,.24,.2,s,0,-1)],'red')
    lock(group,'Curl.fine.'+side,[
      (74*s,113,-12,3,2,s,0,.4),
      (89*s,145,-19,12,10,s,0,.2),
      (91*s,180,-16,8,6,s,0,.5),
      (82*s,206,-6,.21,.2,s,0,.9)],'wine',width=.97)
    lock(group,'Flame.lower.'+side,[
      (41*s,65,-59,6,3,s,-.4,-1),
      (67*s,96,-89,22,12,s,-.4,-1),
      (81*s,133,-115,30,14,s,-.2,-1),
      (101*s,155,-125,19,10,s,-.2,-1),
      (118*s,177,-131,11,6,s,-.1,-1),
      (119*s,202,-122,.24,.28,s,0,-1)],'red')
