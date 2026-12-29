"""04. Longer exchanges at the hips, a level neck, then a late break."""
from dataclasses import replace
from draft import mix,fade
from exchange import Body,Arm
from roll import Foot
import attack

# Slow travel. The swing foot stays lower and is recovered later.
# Hip, trunk, leading arm and rear arm lead (absolute degrees from plumb).
TROT=[
  (.996,12.2,  -39,40, 19,103,  -.284,.189,64),
  (.977,13.8,  -34,51, 12,98,   -.216,.224,58),
  (.973,14.1,  -22,64,  4,87,   -.137,.244,51),
  (.986,13.7,  -12,76, -8,74,   -.054,.254,43),
  (.996,13.2,   -2,83,-18,63,    .011,.252,37),
  (1.004,12.4,  11,97,-31,43,    .109,.221,25),
  (1.012,11.8,  20,104,-41,32,   .204,.175,16),
  (1.018,11.4,  23,110,-48,24,   .298,.121,6),
  (1.014,11.3,  25,111,-49,21,   .352,.059,-2),
  (1.009,11.6,  24,109,-47,24,   .353,.031,-1),
  (1.003,11.8,  22,107,-44,31,   .328,.016,2)]
# At speed she reaches with the knee before the hand, not the shoe.
ROLL=[
  (.998,17.42,-53,26, 25,115, -.351,.286,77),
  (.98,18.4,  -46,42, 15,109, -.257,.338,71),
  (.975,19.11,-32,58, -1,93,  -.106,.384,59),
  (.984,18.94,-14,73,-18,76,   .035,.408,43),
  (.994,17.94, 1,89, -32,55,   .137,.401,34),
  (1.007,16.6,15,108,-51,29,   .278,.355,21),
  (1.016,15.8,26,118,-63,6,    .39,.292,13),
  (1.022,15.1,31,124,-72,-6,   .485,.203,6),
  (1.02,15.5,32,126,-73,-13,   .52,.109,1),
  (1.015,16.1,31,123,-69,-2,   .495,.063,3),
  (1.006,16.7,28,119,-63,12,   .438,.027,4)]
RELEASE={
 'Trot':[(5,2),(2,1),(6,5),(13,12),(24,21),
         (-.169,.022,33,24),(-.254,.046,41,17),(-.341,.078,57,8),
         (-.376,.109,66,5),(-.351,.143,69,4),(-.32,.167,67,3)],
 'Roll':[(6,3),(3,2),(8,6),(19,16),(31,26),
         (-.316,.035,46,30),(-.431,.069,59,22),(-.501,.119,73,13),
         (-.519,.173,81,6),(-.474,.219,84,5),(-.412,.259,81,4)]}


def move_arm(a,p,q,s):
  return Arm(p,q,mix(q,q+a.carry-a.forearm,.78),a.clear+1.63*(1-s),
             a.inward*(.46+.54*s),a.close*s,a.lift*s)


def pace(name,rows,travel,factor):
  for i,((time,b,l,r,al,ar,lag),marks) in enumerate(zip(attack.plan(),rows*2)):
    t=time%50
    h,lean,a,w,p,q,reach,lift,pitch=marks
    b=replace(b,height=h,lean=lean,nod=b.nod*factor,hip=b.hip*factor,
              counter=b.counter*factor,twist=b.twist*factor)
    path=RELEASE[name][i%len(rows)]
    if t<=16:
      support=Foot(.11+travel*(.08-t/100),0,*path)
    else:
      support=Foot(*path,outside=.11+.023*fade(16,41,t))
    free=Foot(reach,lift,pitch,max(0,abs(pitch)-63)*.15,.11+.024*fade(46,9,t))
    guide,other=(ar,al) if time>=50 else (al,ar)
    first=move_arm(guide,a,w,factor)
    second=move_arm(other,p,q,factor)
    if time>=50:
      first,second=second,first
      support,free=free,support
    yield time,b,support,free,first,second,tuple(x*factor for x in lag)


def trot():
  return pace('Trot',TROT,2.1,.489)


def roll():
  return pace('Roll',ROLL,3.36,.815)


def accelerate():
  for t,b,l,r,al,ar,lag in attack.plan():
    # A lower shoulder, quick knee fold, open thumb and a tighter rear sweep.
    b=replace(b,height=b.height-.018,lean=b.lean+6.63,along=b.along+.017,
              counter=b.counter*1.122,nod=b.nod+1.241)
    def toe(foot):
      return replace(foot,air=foot.air*1.049,flex=foot.flex*1.042)
    def press(a):
      rise=fade(-7,32,a.humerus)
      return replace(a,humerus=a.humerus-3.93+6.4*rise,clear=a.clear+1.86,
                     forearm=a.forearm-4.62+7.45*rise,close=a.close*.83)
    yield t,b,toe(l),toe(r),press(al),press(ar),tuple(v*1.17 for v in lag)


def banking(here):
  for t,b,l,r,al,ar,lag in attack.plan():
    body=replace(b,height=b.height-.024,side=b.side+here*.023,
                 bank=b.bank+here*8.31,look=b.look+here*9.43,twist=b.twist+here*2.64)
    def balance(a,j):
      return replace(a,clear=a.clear+(7.76 if here==j else 3.13),
                     inward=a.inward-(1.75 if here==j else 6.5),
                     lift=a.lift-here*j*2.21)
    yield t,body,l,r,balance(al,1),balance(ar,-1),(*lag[:3],lag[3]-here*4.54)


def finish(name):
  for t,b,l,r,al,ar,lag in (trot() if name=='Coast' else roll()):
    if name=='Brace':
      # Keep the chin clear when the chest rises above the plant.
      b=replace(b,height=b.height-.046,lean=b.lean-18.57,nod=b.nod-2.32,along=-.017)
      widen=8.2
      rise=-19.27
      curl=.513
    elif name=='Heavy':
      b=replace(b,height=b.height-.026,lean=b.lean+4.61,nod=b.nod+12.2,counter=b.counter*.75)
      widen=3.3
      rise=-9.36
      curl=1.37
    elif name=='Coast':
      b=replace(b,height=b.height+.002,lean=b.lean-8.57,nod=b.nod+2.3,counter=b.counter*.74)
      widen=3.26
      rise=-32.3
      curl=.379
    else:
      raise KeyError(name)
    def hands(a):
      return replace(a,humerus=a.humerus*.88,forearm=a.forearm+rise,
                     carry=a.carry+rise*1.31,clear=a.clear+widen,close=a.close*curl)
    yield t,b,l,r,hands(al),hands(ar),tuple(v*.81 for v in lag)


def crest():
  for t,b,l,r,al,ar,lag in attack.plan():
    # Dorsiflex the airborne foot. No road constraint until landing.
    def free(f):
      return replace(f,air=.145+.72*f.air,pitch=f.pitch*.71)
    def arms(a):
      return replace(a,clear=a.clear+14.71,close=.173,forearm=a.forearm-22.48)
    yield (t,replace(b,lean=b.lean-3.82,twist=b.twist*1.35),
           free(l),free(r),arms(al),arms(ar),(lag[0]+7,lag[1]+5,lag[2],lag[3]))


PACES={
  'Trot':(trot,1/1.7),'Roll':(roll,1/2.03),'Long':(attack.plan,1/attack.RATE),
  'Break':(accelerate,1/2.198),'Heavy':(lambda:finish('Heavy'),1/1.96),
  'Brace':(lambda:finish('Brace'),1/1.93),'Coast':(lambda:finish('Coast'),1/1.655),
  'CarveL':(lambda:banking(1),1/attack.RATE),'CarveR':(lambda:banking(-1),1/attack.RATE),
  'Vault':(crest,1/2.141)}
