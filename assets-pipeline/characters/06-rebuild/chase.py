"""Attack the clear lane or make space with the shoulder next to a challenger."""
from tracing import Rows,BOTH,ramp,mix
from balance import centre,arm,lag
from pace import AXIS,ROCK,RETURN,SWAP,WIND

# Additional forward drive peaks as the rear leg releases. On fatigue let
# the head fall first and keep less height through recovery.
LUNGE=Rows([(0,21.,2.71,.003,2.),(6,22.,4.1,-.004,2.1),
 (16,25.43,4.74,-.008,3.21),(29,21.83,3.,.003,1.36),
 (43,20.8,2.51,.004,-.73),(50,21.,2.71,.003,-2.)])
HEAVY=Rows([(0,16.41,6.41,-.023,-1.3),(7,19.76,9.72,-.024,.71),
 (16,20.,11.,-.029,1.47),(31,16.74,8.26,-.034,.01),
 (44,14.93,6.08,-.028,1.06),(50,16.41,6.41,-.023,1.3)])
FOLD=Rows([(0,3.1,16.41,-.016),(6,3.74,18.12,-.018),(15,6.14,21.06,-.014),
 (29,7.36,19.38,-.006),(37,5.8,17.64,-.009),(50,3.1,16.41,-.016)])
DUEL={'BlockL':1,'BlockR':-1}

# The inside elbow draws toward the ribs while its thumb rises over the number.
SHIELD=Rows([(0,-31.,93.,104.,10.8,8.7),(13,11.,108.,121.,7.,-6.),
 (25,27.,124.,123.,4.,-10.5),(37,25.,122.,121.,4.,-11.2),
 (49,6.,117.,115.,6.,-8.),(60,-14.,99.,107.,9.,5.6),
 (72,-36.,89.,97.,10.3,8.56),(82,-42.,82.,96.,10.8,10.2),
 (93,-41.,86.,99.,11.4,10.1),(100,-31.,93.,104.,10.8,8.7)])


def legs(track,pose,k,j,t,spent):
  if t<=16:
    track.land(pose,k,j,.4556-.0432*t,*ROCK(t))
  else:
    z,h,pitch,tip,w=RETURN(t)
    if spent:
      ease=ramp(17.,42.,t)*ramp(97.,71.,t)
      h-=.084*ease
      z*=1.-.061*ease
      pitch-=6.8*ease
      tip-=6.8*ease
    track.rise(pose,k,j,z,h,pitch,tip,w)


def race(track,f,mode):
  sign=1 if f%100<50 else -1
  h,yaw,bank,_,twist,_,side=AXIS(f%50)
  spent=mode=='Spent'
  risk=DUEL.get(mode,0)
  if risk:
    tuck,lean,shift=FOLD(f%50)
    pose=centre(track.actor,h+shift,yaw*sign,bank*sign,lean,twist*sign+risk*3.7,
                2.6,side*sign-risk*.009,-risk*tuck,.025,risk*14.)
  else:
    lean,nod,shift,incline=(HEAVY if spent else LUNGE)(f%50)
    pose=centre(track.actor,h+shift,yaw*sign,bank*sign,lean,twist*sign,nod,
                side*sign,-incline*sign,.023 if spent else .044)
  for k,j in BOTH:
    t=(f+(0 if j>0 else 50))%100
    legs(track,pose,k,j,t,spent)
    a,b,c,d,e,grip,shrug,push=SWAP(t)
    forward=ramp(-16.,30.,a)
    if j==risk:
      a,b,c,d,e=SHIELD(t)
      arm(pose,k,j,a,b,c,d,e,.89,5.3,push+4.)
    elif spent:
      arm(pose,k,j,a*.88,b*.92,c*.91,d+2.21,e+3.3,.41,shrug-2.,push*.72)
    else:
      arm(pose,k,j,a-4.+6.1*forward,b+3.4-4.*forward,c,d+2.,e,.93,
          shrug+1.5,push*1.24)
    spring,swing,lift=WIND(t%50)
    lag(pose,k,j,spring+1.7*j*risk,swing,13.7 if spent else 22.4,
        lift-.31*sign*j*yaw,.63+2.23*forward)
  return pose
