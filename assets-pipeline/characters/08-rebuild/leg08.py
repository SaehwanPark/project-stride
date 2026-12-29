"""08H1. Short sprinter's legs, knee folds and an asymmetrical patella."""
from math import pi,tau,sin,cos
from grid08 import group,BOTH,mix,fabric,lining,steps,Rail,spot,gate,power
from tint08 import cell,rgb,tints

# outer, inner, foremost and rearmost at each horizontal section.
LEG=Rail(
  (475.,93.41,16.8,61.4,-37.8),(498.,105.47,9.27,70.83,-36.23),
  (520.,110.46,10.,76.71,-38.93),(540.,113.33,11.97,78.17,-37.4),
  (554.,113.8,14.17,78.45,-37.41),(565.,113.12,16.68,76.89,-36.64),
  (582.,111.47,20.68,73.72,-34.19),(598.,108.73,25.3,69.1,-31.2),
  (614.,104.92,29.04,63.48,-25.43),(631.,100.52,31.77,55.31,-21.67),
  (645.,99.56,34.25,49.37,-20.04),(658.,100.34,37.23,50.47,-21.49),
  (669.,102.43,40.76,47.4,-24.62),(684.,106.23,47.76,41.43,-30.9),
  (697.,111.77,51.81,37.52,-35.79),(719.,119.44,50.91,34.22,-41.25),
  (738.,122.4,50.3,33.2,-43.09),(755.,122.94,51.68,31.27,-42.88),
  (778.,122.79,58.2,28.49,-38.64),(803.,119.23,66.25,26.67,-30.51),
  (832.,116.12,75.01,25.14,-20.47),(860.,114.39,80.42,23.94,-14.71),
  (880.,114.06,80.4,23.7,-12.79),(897.,116.21,77.42,24.08,-14.71),
  (910.,116.53,77.,23.7,-16.74),(924.,117.64,76.01,33.61,-17.67))


def limb(a,t,ease=.0):
  ex,med,front,back=LEG(t)
  s=sin(a)
  f=cos(a)
  quadriceps=spot(t-588.,43.)
  above=spot(t-614.,23.)
  press=spot(t-654.,33.)
  below=spot(t-722.,33.)
  ease-=2.19*gate(t,559.,529.)
  w=(ex-med)*.5+ease
  radius=(front-back)*.5+ease
  x=.5*(ex+med)+s*w
  d=.5*(front+back)+power(f,.944+.045*quadriceps)*radius
  # Medial teardrop and tendon over the outer side have different lengths.
  frontSide=gate(f,.11,.63)
  behind=gate(f,-.31,-.85)
  x+=s*above*1.43*spot(s+.824,.204)
  d+=frontSide*(above*spot(s+.49,.299)*2.9+quadriceps*spot(s-.43,.41)*2.42)
  d-=behind*press*2.18*spot(abs(s)-.49,.224)
  d+=below*spot(s+.18,.26)*frontSide*1.34
  knee=spot(s+.14,.415)*spot(t-658.,14.51)
  d+=2.6*frontSide*knee
  return x,d


TAN,DAWN,DUSK,DEEP=map(rgb,['#F09A68','#FFCB90','#CB6D49','#A24635'])


def colour(a,t):
  x=sin(a)
  d=cos(a)
  top=gate(t,566.,531.)
  light=spot(x+.24,.211)*spot(t-564.,36.)*gate(d,.37,.91)
  shin=spot(x+.21,.174)*spot(t-712.,28.)*gate(d,.41,.82)
  knee=spot(x+.120,.33)*spot(t-654.,10.92)*gate(d,.38,.81)
  tendons=spot(abs(x+.06)-.51,.175)*spot(t-670.,19.)
  deep=spot(t-647.+5.8*x,8.)*gate(d,-.31,-.8)
  skin=mix(TAN,DAWN,.71*light+.544*knee+.57*shin)
  day=mix(skin,DUSK,min(1.,.588*top+.483*tendons+.812*deep))
  return day,mix(DEEP,day,.31+.16*light)


def segment(code,title,j,k,start,end,intervals):
  c=group(code+k,title+' '+k)
  rows=[]
  day=[]
  night=[]
  for u in steps(intervals):
    t=mix(start,end,u)
    edge=[]
    for v in steps(71,False):
      a=tau*v
      x,d=limb(a,t)
      edge.append((x*j,t,d))
      diffuse,shade=colour(a,t)
      day.append(diffuse)
      night.append(shade)
    rows.append(edge)
  p=fabric(c,title+' '+k,rows,cell('#F09A68','#BA5C41','wash'),loop=True,
           inside=j<0,side08=k)
  tints(p,day,night)
  lining(c,p,.875)


def draw():
  for k,j in BOTH:segment('H1','Thigh',j,k,491.,625.,57)


def knee():
  for k,j in BOTH:segment('H2','Knee',j,k,625.,688.,38)


def shin():
  for k,j in BOTH:segment('H4','Calf',j,k,688.,916.,81)
