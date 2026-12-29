"""Two preparatory breaths. Left support and the first rising stride."""
from math import sin,cos
from track_tools.puppet import point,rx,ry,rz
from mountain import LR,Stroke,FULL,lerp,ease
from climbing import setup,spine,reach,settle,run
from trailroll import contact,step,LOPE,ROLL,path

INHALE=Stroke((.0,.14),(.17,1.),(.34,.02),(.53,.89),(.687,.0),(.81,.64),(1.,.17))


def grid(rig,feet,t):
  lung=INHALE(t)[0]
  ready=ease(t,.472,.987)
  turn=ease(t,.116,.23)*ease(t,.53,.284)
  ahead=lerp(.028,.078,ready)
  root=point(.026-.031*ready,ahead,.881-.089*ready+.0073*lung)
  pose=setup(rig,root)
  tilt=12.+19.6*ready-2.21*lung
  hip=rx(6.+6.1*ready)@rz(-4.-5.*ready)
  rib=rz(9.+10.3*ready)@rx(tilt)
  head=rz(-9.*turn)@rx(3.1+13.7*turn+3.64*ready)
  spine(pose,hip,rib,head)
  left=contact(feet,'L',1,LOPE,.278,2.1,1.2)
  pitch=28.+20.*ready
  right=contact(feet,'R',-1,LOPE,-.244,pitch,pitch*.68,.134)
  step(pose,feet,'L',1,.0,left)
  step(pose,feet,'R',-1,.5,right)
  reach(pose,'L',1,16.3+46.*ready,132.-18.*ready,17.6,2.,.29+.56*ready,-5.-5.*ready,1.)
  reach(pose,'R',-1,-12.-25.9*ready,117.-32.*ready,14.,9.+3.*ready,
        .26+.57*ready,8.1+4.*ready,2.4+3.*ready)
  settle(pose,.0,.043+.074*ready,lung,ready,clear=ready)
  return pose


BACK=Stroke((.0,-.244,48.,.0),(.087,-.277,54.,.0),(.157,-.318,78.,.127),
            (.235,-.174,81.,.392),(.312,.048,53.,.361),(.419,.266,11.,.164),
            (.478,.315,1.4,.045),(.5,.278,2.1,.0))


def join(pose,finish,d):
  if d>=1.:return finish
  if d<=0.:return pose
  pose.root=pose.root.lerp(finish.root,d)
  pose.location.clear()
  for b in pose.bones:
    n=b.name
    pose.delta[n]=pose.rotation(n).slerp(finish.rotation(n),d)
  return pose


def start(rig,feet,t):
  if t==0.:return grid(rig,feet,1.)
  phase=2.*t*t if t<.5 else t
  base=run(rig,feet,LOPE,phase)
  if t>=.68:return base
  opening=ease(t,.0,.386)
  root=point(-.005+.021*sin(FULL*phase),.078-.082*opening,.793+.101*opening)
  pose=setup(rig,root)
  hip=rx(12.-6.*opening)@rz(-9.+13.*opening)
  rib=rz(19.3-34.*opening)@rx(31.-5.71*opening)
  spine(pose,hip,rib,rz(-.93*opening)@rx(6.74-3.3*opening))
  if phase<.16:
    pitch,flex=ROLL(phase)
    left=contact(feet,'L',1,LOPE,.278-2.1*phase,pitch,flex)
  else:
    left=path(feet,LOPE,'L',1,phase)
  if t<=.5:
    forward,pitch,gap=BACK(t)
    right=contact(feet,'R',-1,LOPE,forward,pitch,lerp(.68*48.,1.2,ease(t,.0,.37)),
                  lerp(.134,.11,opening))
    right[0].z+=gap
  else:
    right=path(feet,LOPE,'R',-1,phase-.5)
  step(pose,feet,'L',1,phase,left)
  step(pose,feet,'R',-1,phase,right)
  reach(pose,'L',1,62.3-104.*opening,114.-26.*opening,17.6,2.+11.*opening,
        .85,lerp(-10.,12.,opening),1.+5.5*opening)
  reach(pose,'R',-1,-37.9+96.*opening,85.+32.3*opening,14.+5.*opening,12.-10.*opening,
        .83,lerp(12.1,-10.,opening),5.4-4.8*opening)
  settle(pose,phase,.117+.521*opening,.17,1.,clear=1.-opening)
  pose=join(pose,base,ease(t,.394,.68))
  if .5<=t<=.66:
    step(pose,feet,'R',-1,phase,right)
  return pose


def rest(rig,feet,t,j):
  breath=sin(FULL*t)
  lift=sin(FULL*(t-.217))
  pose=setup(rig,point(j*.015*lift,.028,.935+.0057*breath))
  spine(pose,rz(-j*2.5)@rx(2.),rz(j*3.)@rx(8.-4.1*breath),
        rz(j*4.7*lift)@rx(9.11-5.86*lift))
  for k,m in LR:
    foot=contact(feet,k,m,LOPE,.109+.11*j*m,.0,.0,.132)
    step(pose,feet,k,m,.0,foot)
    reach(pose,k,m,9.+6.*j*m+2.6*lift,144.-4.*breath,17.,.0,
          .196+.117*breath,2.*lift,2.84*breath)
  settle(pose,t,.062,breath,.0,stop=.37+.161*lift)
  return pose
