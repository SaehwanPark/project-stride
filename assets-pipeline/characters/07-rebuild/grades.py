"""Long outer calf, rounded inner thigh. The hem of the liner ends below the shorts."""
from math import sin,cos,pi
from mountain import FULL,LR,part,sweep,Stroke,shade,ease,lerp,trace,net
from midsun import paint,tone,hues
from ridge import DAY,SUN,LINE

# Height, inner and outer x, front, side and back in the original's profile.
HIPS=Stroke((370.,0.,68.,63.,15.,-36.),(392.,0.,77.,66.,13.,-47.),
            (416.,0.,87.,68.,7.,-59.),(442.,0.,98.,68.,4.,-68.),
            (465.,0.,103.,65.,2.,-67.),(482.,0.,104.,66.,1.,-62.),
            (497.,2.,106.,70.,2.,-60.),(523.,6.,108.,70.,3.,-57.),
            (547.,9.,107.,67.,5.,-51.),(568.,13.,106.,65.,5.,-48.))
LEG=Stroke((535.,11.,102.,62.,3.,-47.),(551.,12.,104.,65.,5.,-48.),
           (566.,14.,104.,64.,5.,-47.),(587.,18.,103.,60.5,5.,-44.),
           (610.,24.,99.,55.,5.,-39.),(628.,27.,96.,47.,2.,-36.),
           (644.,30.,95.,41.,1.,-35.),(657.,33.,96.,40.,1.,-37.),
           (668.,36.,98.,37.,-2.,-39.),(682.,42.,102.,32.,-5.,-44.),
           (695.,46.,107.,27.,-9.,-48.),(709.,47.,112.,23.,-12.,-54.),
           (720.,45.,115.,20.,-15.,-58.),(735.,44.,118.,18.,-19.,-60.),
           (752.,43.,119.,19.,-19.,-61.),(769.,45.,119.,17.,-18.,-59.),
           (793.,51.,117.,14.,-19.,-56.),(821.,60.,113.,8.,-20.,-49.),
           (848.,68.,110.,5.,-20.,-43.),(877.,73.,108.,3.,-20.,-40.),
           (896.,72.,110.,5.,-18.,-40.),(922.,68.,114.,15.,-15.,-45.))


def inner(j,y,s,grow=0.):
  lo,hi,front,side,back=HIPS(y)
  a=pi*s
  b=a*2.-pi*.5
  # Both profiles meet at front and back until the inseam branches.
  fork=ease(y,410.,482.)
  arc=sin(a)
  x=lerp(hi*arc,lo+(hi-lo)*(.5+.5*sin(b)),fork)
  swing=lerp(a,b,fork)
  z=side+(front-side if s<.5 else side-back)*cos(swing)
  return j*(x+grow*lerp(arc,sin(b),fork)),y,z+grow*cos(swing)


def base():
  c=part('V','Drill')
  for k,j in LR:
    rows=[]
    for t in sweep(39):
      row=[]
      for s in sweep(48):
        y=lerp(370.,562.+3.12*cos(2.*pi*s),t)
        row.append(inner(j,y,s))
      rows.append(row)
    training=net(c,'Drill '+k,rows,paint('#3E3A38','#291F19'),reverse=j<0)
    trace(c,training,.79,'#30180E')


def limb(j,y,a,d=0.):
  inner,outer,forward,mid,rear=LEG(y)
  s,h=sin(a),cos(a)
  x=.5*(outer+inner)+(.5*(outer-inner)+d)*s
  x-=2.7*shade(y-624.,20.)*shade(s+.83,.29)*max(h,0.)
  f=mid+((forward-mid) if h>0. else (mid-rear))*h
  f+=3.1*shade(y-652.,12.7)*shade(s+.058,.37)*max(h,0.)
  f-=2.6*shade(y-750.,24.)*shade(s+.432,.314)*max(-h,0.)
  return j*x,y,f+h*d


def legs():
  c=part('W','Knees')
  apricot,honey,cider=map(tone,(DAY,'#FFE6BB',SUN))
  for k,j in LR:
    rows=[]
    colours=[]
    for t in sweep(66):
      y=lerp(535.,757.,t)
      row=[]
      for s in sweep(54,True):
        a=FULL*s
        h,u=cos(a),sin(a)
        row.append(limb(j,y,a))
        warm=.32*shade(y-654.,28.)+.46*ease(y,578.,561.)
        flesh=lerp(apricot,cider,warm)
        gleam=shade(y-596.,31.)*shade(u-.23,.26)+shade(y-652.,12.2)*shade(u-.04,.361)
        flesh=lerp(flesh,honey,.61*gleam*max(h,0.))
        hollow=shade(y-675.+4.*u,3.2)*shade(u,.55)*max(-h,0.)
        pigment=lerp(flesh,cider,.66*hollow)
        colours.append((pigment,lerp(cider,flesh,.13)))
      rows.append(row)
    skin=net(c,'Knee '+k,rows,paint(DAY,SUN,'wash'),ring=True,reverse=j<0,knee=k)
    trace(c,skin,1.08,LINE)
    hues(skin,colours)


def stocking():
  c=part('X','Uphill')
  for k,j in LR:
    rows=[]
    for t in sweep(41):
      row=[]
      for s in sweep(42,True):
        a=FULL*s
        row.append(limb(j,lerp(729.+5.*cos(a),918.,t),a,1.31))
      rows.append(row)
    sock=net(c,'Uphill '+k,rows,paint('#5A725D','#393F30'),ring=True,reverse=j<0)
    trace(c,sock,1.12,'#2A2922')
