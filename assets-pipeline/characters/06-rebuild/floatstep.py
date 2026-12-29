"""Both soles in the air, then a short staggered stance to catch breath."""
from tracing import Rows,BOTH,ramp,mix
from balance import centre,arm,lag

# A step above the road. Preserve the leading foot and land in the same phase.
TUCK=Rows([
 (0,.309,.318,18.,-29.,55.,14.),(13,-.037,.307,41.,7.,97.,26.),
 (26,-.32,.418,62.,28.,123.,34.),(39,-.47,.523,81.,20.,114.,35.),
 (50,-.341,.631,73.,4.,86.,29.),(63,-.121,.672,50.,-27.,61.,22.),
 (78,.193,.546,31.,-51.,23.,17.),(91,.354,.382,16.,-48.,29.,13.),
 (100,.309,.318,18.,-29.,55.,14.)])
ROLL=Rows([(0,18.1,1.6,-5.4,-7.3),(12,21.6,6.4,.91,-3.1),
 (27,22.3,7.2,6.9,3.7),(39,19.4,4.6,7.1,6.2),(50,18.1,1.6,5.4,7.3)])


def hang(track,f):
  lean,nod,turn,wave=ROLL(f%50)
  sign=1 if f%100<50 else -1
  pose=centre(track.actor,.934,turn*sign,-.26*turn*sign,lean,-turn*sign,nod,0.,wave*sign)
  for k,j in BOTH:
    t=(f+(50 if j<0 else 0))%100
    z,h,tilt,a,b,fan=TUCK(t)
    track.rise(pose,k,j,z,h,tilt,tilt)
    arm(pose,k,j,a,b,b-11.,fan,14.,.25,3.,.18*a)
    lag(pose,k,j,wave*sign,11.1,29.,-3.4+j*wave*sign,1.)
  return pose


REST=Rows([
 (0,.902,13.,7.,1.1,27.,2.9),(12,.894,16.,9.,-.91,22.,-2.4),
 (27,.908,12.,4.24,-1.31,28.,2.7),(39,.91,11.8,5.,-.7,30.,.43),
 (51,.897,15.6,8.74,1.5,24.,-1.3),(64,.906,13.4,6.2,2.7,29.,2.3),
 (78,.915,9.7,1.2,2.21,34.,.1),(89,.911,11.,2.7,2.69,31.,1.9),
 (100,.902,13.,7.,1.1,27.,2.9)])


def spent(track,f,side):
  h,lean,nod,turn,wrist,delay=REST(f)
  pose=centre(track.actor,h,-3.*side,-2.4*side,lean,side*turn,nod,
              -.01*side,1.67*side,.017,turn*side)
  for k,j in BOTH:
    front=j==side
    track.land(pose,k,j,.213 if front else -.021,1.69 if front else 8.14,
               1.62 if front else 4.71,.138,4.)
    arm(pose,k,j,-4.1 if front else 6.3,wrist,wrist-8.,20.7,18.,.18,delay*.6,turn*j)
    lag(pose,k,j,delay*.42,delay,2.4,delay*.31,-.21*delay)
  return pose
