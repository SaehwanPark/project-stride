"""A small lift on the back toe, two brisk breaths and a direct launch."""
from tracing import Rows,BOTH,mix,ramp
from balance import centre,arm,lag

# Pelvis height, upper-body angle, chin, side look, rear heel, drive, tip lag.
READY=Rows([
 (0,.908,9.,1.,0.,16.,.05,.2),(11,.91,8.,6.,-7.,19.,.09,1.1),
 (19,.894,15.,14.,-13.,31.,.28,-2.4),(27,.906,10.,7.,-9.,18.,.11,2.77),
 (35,.917,8.,.1,1.,15.,.03,-1.6),(43,.904,12.,2.,.6,23.,.19,.6),
 (51,.89,16.,5.,-1.,32.,.31,1.94),(59,.891,14.,1.,0.,24.,.27,-1.16),
 (69,.857,21.,3.42,0.,27.,.49,-2.13),(81,.79,33.,6.,0.,34.,.81,-5.61),
 (91,.758,42.4,7.1,0.,41.,1.,1.69),(97,.752,43.1,5.6,0.,42.,1.,2.24),
 (100,.754,43.,5.,0.,42.,1.,1.3)])


def ready(track,f):
  h,body,nod,turn,rear,brace,swing=READY(f)
  pose=centre(track.actor,h,-5.-4.*brace,-1.71,body,4.3+8.7*brace,nod,.008,
              -.21-.81*brace,.021+.021*brace,turn)
  track.land(pose,'L',1,.278,2.+3.16*brace,2.13)
  track.land(pose,'R',-1,-.153,rear,6.21)
  for k,j in BOTH:
    a=(-6.,23.,16.,20.5,17.,.23,0.,0.) if j==1 else (8.,34.,31.,13.,12.,.26,.46,.76)
    b=(-63.71,16.75,22.,22.7,18.91,.67,1.32,-9.7) if j==1 else (24.3,122.,127.,14.,-6.,.66,1.,9.61)
    arm(pose,k,j,*(mix(p,q,brace) for p,q in zip(a,b)))
    lag(pose,k,j,swing,-swing*.5,2.3+5.*brace,j*brace*2.31,brace*.83)
  return pose


# First upper and lower arms act against one another before the first right step.
BOLT=Rows([
 (0,.754,43.,5.,-9.,13.,-63.71,16.75,24.3,122.,.0),
 (9,.748,45.,7.,-7.,10.,-49.,34.,21.,116.,-2.8),
 (17,.776,43.,7.,-2.8,3.,-25.,58.,4.,94.,4.1),
 (23,.807,41.,6.,2.,-5.,9.,91.,-27.,61.,9.36),
 (28,.841,38.,5.,6.,-9.,27.,123.,-51.,32.,8.1),
 (36,.88,34.,4.,10.,-13.,39.,139.,-69.,-5.,-6.38),
 (44,.877,32.,3.,9.,-11.,23.,126.,-54.,24.,-3.1),
 (50,.843,33.,4.,6.,-7.,5.,101.,-33.,54.,.4),
 (57,.834,34.,5.,2.,-2.,-15.,71.,-8.,77.,5.82),
 (66,.872,29.,3.,-6.,6.,-54.,22.,24.,121.,2.36),
 (76,.918,24.,2.,-9.,11.,-62.,12.,36.,139.,-3.79),
 (86,.924,21.,1.9,-8.,9.,-59.,15.,31.,133.,-.81),
 (100,.887,20.,3.,-6.,7.,-37.,44.,.74,103.,.67)])
# R heel leaves first and is brought down across the start. L follows after the push.
FIRST=Rows([(6,-.19,.184,43.,9.),(13,-.232,.263,62.,46.),
 (20,-.182,.436,69.,66.),(28,.021,.521,41.,41.),
 (34,.189,.469,24.,24.),(41,.276,.309,4.3,4.3),
 (47,.218,.202,3.,3.),(50,.15,.138,6.,5.)])
FOLLOW=Rows([(28.3,-.09,.201,49.8,17.3),(33,-.23,.258,61.,47.),
 (40,-.39,.341,72.,63.),(51,-.423,.475,74.,74.),
 (62,-.214,.563,59.,59.),(71,.019,.508,36.,36.),
 (83,.245,.413,12.,12.),(91,.299,.28,.21,.21),
 (97,.219,.188,1.76,1.76),(100,.15,.135,3.7,3.7)])


def start(track,f):
  if f==0:
    return ready(track,100)
  h,lean,nod,yaw,twist,lu,ll,ru,rl,swing=BOLT(f)
  drive=ramp(0.,35.,f)
  pose=centre(track.actor,h,yaw,-1.71+.12*drive*yaw,lean,twist,nod,.008-.014*drive,
              -1.+.09*yaw,.042,0.)
  if f<=28.3:
    t=f/28.28427
    track.land(pose,'L',1,.278-.336*t*t,5.16+44.64*t**3,2.13+15.17*t**4)
  else:
    track.rise(pose,'L',1,*FOLLOW(f))
  if f<=6:
    track.land(pose,'R',-1,-.153-.003*f,42.+f,6.2+.45*f)
  elif f<50:
    track.rise(pose,'R',-1,*FIRST(f))
  elif f<=66:
    t=(f-50)/16.
    track.land(pose,'R',-1,.293-.385*t,6.+36.*t**3,5.+7.*t*t)
  else:
    track.rise(pose,'R',-1,*FOLLOW(28.3+(f-66)*.97))
  for k,j in BOTH:
    a,b=(lu,ll) if j>0 else (ru,rl)
    lift=ramp(-16.,27.,a)
    arc=ramp(-69.,-48.,a)*ramp(6.,-28.,a)
    free=ramp(16.,0.,f) if j==1 else 0.
    arm(pose,k,j,a,b,b+4.,16.-5.*lift+6.7*free,12.-18.*lift+8.11*arc+5.67*free,
        .67+.12*drive,.7+lift,9.*(lift*2.-1.))
    lag(pose,k,j,swing,swing*.82,7.+12.73*drive,-.28*yaw*j+.12*swing,2.*lift)
  return pose
