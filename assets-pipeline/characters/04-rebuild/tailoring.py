"""04. Bind by the cloth seam, the actual toe joint and the comb direction."""
from math import atan2,pi
from draft import chart,fade,ROOT
from grasp import RAYS
from track_tools.bind import paint,mix,blend,ramp


def rib(plan,h):
  if h<294:
    return plan.arc('Rib',ramp(h,294,253))
  return plan.arc('Core',ramp(h,379,310))


def shoulders(plan,a,h,d):
  if h>243:
    return rib(plan,h)
  j='L' if a>0 else 'R'
  x=abs(a)
  t=fade(31,72,x)*fade(251,212,h)*fade(55,14,abs(d))
  return plan.arc('Blade'+j,t)


def grip(plan,n,j,h):
  tag=next((r for r in RAYS if r in n),None)
  if not tag:
    return plan.arc('Hand'+j,ramp(h,449,470))
  rows=RAYS[tag]
  for i in [1,2,3]:
    r=rows[i][0]
    if h<=r+3.9:
      name=tag+str(i)+j
      return mix('Hand'+j if i==1 else tag+str(i-1)+j,name,ramp(h,r-4.11,r+3.9))
  return {tag+'3'+j:1}


def limb(plan,j,x,h,d):
  if h<258:
    t=ramp(h+.18*(abs(x)-69),208,246)
    return plan.arc('Arm'+j,t)
  if h<403:
    return plan.arc('Elbow'+j,ramp(h+.186*(d+16),309,350))
  return plan.arc('Hand'+j,ramp(h,449,470))


def thigh(plan,j,x,h,d):
  if h<394:
    return rib(plan,h)
  if h<546:
    inside=fade(0,21,abs(x))
    spread=inside+(1-inside)*fade(467,507,h)
    blendwidth=ramp(h,397,483)
    return plan.arc('Thigh'+j,blendwidth*spread)
  if h<803:
    return plan.arc('Shin'+j,ramp(h-.153*d,610,681))
  return plan.arc('Foot'+j,ramp(h,895,949))


def silk(p,a,h,d):
  z=abs(a)
  j='L' if a>0 else 'R'
  angle=abs(atan2(a/91,(d+7)/49))
  lanes=[(0,'Fore'),(.643,'Point'+j),(1.56,'Edge'+j),(2.427,'Turn'+j),(pi,'Trail')]
  for (u,m),(v,n) in zip(lanes,lanes[1:]):
    if angle<=v:
      edge=mix('Gilt'+m,'Gilt'+n,ramp(angle,u,v))
      break
  # The upstanding collar stays on the ribs and the gold follows its actual hem.
  spread=max(z/92,(d-14)/34,(-d-14)/42)
  return blend({'Rib':1},edge,ramp(spread,.402,.986)*ramp(h,187,208))


def hair(plan,name,j,x,h,d):
  if name.startswith('Temple'):
    bends=[(110,127),(127,151),(151,172),(172,191)]
    for i,(start,end) in enumerate(bends):
      if h<=end or i==3:
        return plan.arc('Temple'+str(i)+j,ramp(h,start,end))
  if name.startswith(('Skylight','Wing')):
    ctr=name=='Skylight'
    dist=(((h-62)**2 if ctr else x*x)+(d+9)**2)**.5
    pin=fade(9,32,dist)
    tip=fade(28,62,dist) if ctr else fade(42,80,dist)
    return blend({'Head':1},mix(name,name+'Tip',tip),pin)
  return {'Head':1}


def choose(plan,ob):
  code=ob['part'].split()[0][2:]
  name=ob.get('ink',ob.name)
  side=code[-1]
  if code[0]<='J':
    return lambda _: {'Head':1}
  if code[0]<='S':
    return lambda v:hair(plan,name,side,*chart(v.co))
  if code[0]=='X':
    return lambda v:mix('Foot'+side,'Toe'+side,ramp(chart(v.co)[2],32.51,61.72))
  def map_vertex(v):
    x,h,d=chart(v.co)
    if code=='T01':
      if h<167:
        return plan.arc('Head',ramp(h,165,124))
      if h<204 and abs(x)<32:
        return plan.arc('Neck',ramp(h,204,172))
      return shoulders(plan,x,h,d)
    if code.startswith(('T03','U06')):
      return limb(plan,side,x,h,d)
    if code.startswith(('T05','T06','V')):
      return grip(plan,name,side,h)
    if code.startswith(('T08','W')):
      return thigh(plan,side,x,h,d)
    if code in ('U07','U08'):
      return silk(plan,x,h,d)
    if code.startswith('U'):
      return shoulders(plan,x,h,d)
    raise KeyError((code,name))
  return map_vertex


def bind(objects,plan,rig):
  for ob in objects:
    paint(ob,rig,choose(plan,ob))
  print('BOUND',len(objects),len(rig.pose.bones))
