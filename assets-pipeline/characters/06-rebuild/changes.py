"""Short-stepping, building pace and letting the next step arrest the body."""
from tracing import Rows,BOTH,ramp,mix
from balance import centre,arm,lag
from pace import WIND

# From toe release to the next strike. Coordinates are ankle position and pitch.
LIGHT=Rows([(16,-.139,.164,29.74),(24,-.267,.227,48.),(35,-.347,.315,61.),
  (44,-.328,.376,65.),(55,-.218,.388,55.),(66,-.062,.357,31.),
  (78,.104,.291,9.),(88,.208,.217,-4.),(95,.202,.163,-2.),
  (100,.145,.135,3.)])
LEVEL=Rows([(16,-.183,.196,41.),(23,-.381,.297,62.),(32,-.483,.468,84.),
  (44,-.391,.597,83.),(52,-.261,.631,72.),(62,-.116,.58,51.),
  (73,.099,.499,32.),(84,.303,.372,8.),(91,.368,.258,.4),
  (96,.319,.191,2.),(100,.24,.144,6.)])
CHECK=Rows([(16,-.136,.157,22.),(25,-.241,.228,44.),(36,-.294,.309,55.),
  (48,-.213,.356,49.),(58,-.097,.352,28.),(70,.116,.322,11.),
  (85,.252,.225,-4.),(93,.231,.179,-7.),(100,.153,.136,-1.)])

# Pulse of the torso between left and right pressure. Hip height, inclination,
# head carried up/down, turn and shoulder bank.
TAP=Rows([(0,.891,12.,2.,5.,.1),(7,.859,13.6,3.1,2.,-1.9),
  (16,.893,14.2,2.,-4.,-1.4),(28,.932,11.3,1.4,-6.1,.5),
  (37,.933,10.4,1.4,-7.,.78),(50,.891,12.,2.,-5.,-.1)])
DRIVE=Rows([(0,.901,17.,2.,7.,.6),(7,.872,18.4,3.,3.1,-1.6),
  (16,.911,17.6,2.8,-4.1,-1.26),(28,.95,15.,1.3,-8.8,.94),
  (36,.953,15.6,1.,-9.31,1.9),(50,.901,17.,2.,-7.,-.6)])
SLOW=Rows([(0,.895,4.2,.4,4.,.17),(7,.842,4.,-1.,1.21,-1.1),
  (16,.866,6.,1.43,-2.7,-1.),(27,.912,7.3,3.,-5.4,1.17),
  (39,.918,6.,2.34,-5.,1.),(50,.895,4.2,.4,-4.,-.17)])

# Independent strokes in the low and high gears, and a more open hand on braking.
PADDLE=Rows([(0,-23.,59.,63.,15.),(9,-5.,79.,88.,10.),(20,16.,109.,114.,-1.),
  (30,22.,118.,120.,-4.),(39,18.,113.,109.,-1.),(50,2.,91.,87.,6.),
  (61,-21.,64.,59.,14.),(70,-34.,42.,36.,17.),(81,-41.,36.,34.,15.),
  (91,-36.,43.,45.,16.),(100,-23.,59.,63.,15.)])
PRESS=Rows([(0,-34.,54.,62.,18.),(9,-7.,89.,91.,8.),(19,24.,126.,131.,-2.),
  (29,30.,135.,133.,-5.),(39,19.,126.,121.,-2.),(50,-2.,99.,93.,5.),
  (61,-35.,53.,51.,18.),(70,-54.,22.,19.,14.),(81,-59.,11.,9.,11.),
  (91,-52.,26.,24.,16.),(100,-34.,54.,62.,18.)])
EASE=Rows([(0,-28.,37.,31.,21.),(13,-4.,68.,77.,14.),(24,16.,99.,96.,1.),
  (33,18.,104.,102.,2.),(42,9.,94.,81.,7.),(55,-12.,63.,58.,14.),
  (66,-30.,37.,29.,21.),(78,-42.,18.,13.,19.),
  (89,-39.,21.,18.,19.),(100,-28.,37.,31.,21.)])

GEARS={
 'Tap':(2.1,TAP,LIGHT,PADDLE,.42,8.1),
 'SettleIn':(3.15,DRIVE,LEVEL,PRESS,.62,13.7),
 'CheckStep':(2.21,SLOW,CHECK,EASE,.24,5.34)
}


def run(track,f,name):
  length,torso,feet,arms,grip,draft=GEARS[name]
  h,lean,nod,twist,bank=torso(f%50)
  sign=1 if f%100<50 else -1
  pose=centre(track.actor,h,-twist*.71*sign,bank*sign,lean,twist*sign,nod,
              .006*sign*min(1.,(50-f%50)*.11,(f%50)*.11),-.62*bank*sign)
  for k,j in BOTH:
    t=(f+(0 if j>0 else 50))%100
    if t<=16:
      arc=t/16.
      angle=mix(feet(100)[2],feet(16)[2],ramp(.32,1.12,arc))
      tip=mix(feet(100)[2]*.71,9.,ramp(.4,1.,arc))
      track.land(pose,k,j,.11+length*(.08-t*.01),angle,tip)
    else:
      z,y,pitch=feet(t)
      track.rise(pose,k,j,z,y,pitch,mix(9.,pitch,ramp(16.,32.,t)))
    a,b,c,d=arms(t)
    ahead=ramp(-19.,24.,a)
    arm(pose,k,j,a,b,c,18.2-9.86*ahead,d,grip,1.34*ahead,(ahead-.5)*10.)
    spring,swing,lift=WIND(f%50)
    drop=.34 if name=='CheckStep' else .69
    lag(pose,k,j,drop*spring,drop*swing,draft,drop*lift,-1.43*bank*sign*j)
  return pose
