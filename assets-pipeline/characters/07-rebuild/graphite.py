"""Sculpted quarters, heel cup and toe guard over the orange sole."""
from math import sin,cos,pi,copysign
from mountain import LR,Stroke,part,sweep,trace,net,ease,lerp,FULL,shade
from passage import BLACK,FLOOR,FIRE,OIL,VARNISH,ROCK,x_at
from midsun import paint,hues,tone

UP=Stroke((-59.,.12,955.),(-56.,12.2,925.),(-52.,18.,910.),
          (-45.,22.,908.),(-30.,25.71,915.),(-16.,26.,919.),
          (0.,25.,912.),(12.,24.9,902.),(24.,26.,913.),
          (40.,27.51,929.),(56.,31.61,939.),(71.,32.43,945.),
          (84.,27.61,946.),(92.,21.,949.),(98.,13.,953.),(100.7,.23,961.))


def upper(j,f,a,d=0.):
  w,high=UP(f)
  low=FLOOR(f)[1]+2.
  h=cos(a)
  r=sin(a)
  x=x_at(f)+w*copysign(abs(r)**.713,r)+d*r
  return j*x,low-(low-high)*copysign(abs(h)**.946,h)-d*h,f


def shell():
  c=part('AS','Basalt')
  for k,j in LR:
    rows=[]
    shades=[]
    for t in sweep(78):
      f=lerp(-59.,100.7,t)
      ring=[]
      for s in sweep(40):
        a=(s-.5)*3.27
        ring.append(upper(j,f,a))
        layer=.19*shade(f-18.,36.)*shade(abs(a)-1.09,.417)
        lit=tone('#756157')*(1.-layer)
        shades.append((lit,lit*.53))
      rows.append(ring)
    shoe=net(c,'Basalt '+k,rows,paint(ROCK,OIL,'wash'),reverse=j<0,shoe=k)
    trace(c,shoe,.66,BLACK)
    hues(shoe,shades)


def collar():
  c=part('AT','Heel')
  cap=Stroke((0.,913.,20.,27.),(.092,904.,22.,30.),
             (.168,903.,24.,32.),(.253,906.,26.4,34.),
             (.376,915.,27.,36.3),(.55,926.,27.,37.55),
             (.851,947.,26.,38.),(1.,953.,25.,38.5))
  for k,j in LR:
    rows=[]
    for t in sweep(30):
      y,w,r=cap(t)
      ring=[]
      for s in sweep(50,True):
        a=FULL*s
        u=90.6+w*sin(a)
        h=y+(8.86*sin(a)**2-1.64*cos(a))*ease(t,.84,.0)
        z=-18.+r*cos(a)
        ring.append((j*u,h,z))
      rows.append(ring)
    shoe=net(c,'Heel '+k,rows,paint('#635146','#362821'),ring=True,reverse=j<0,shoe=k)
    shoe.data.materials.append(paint('#46322C','#271E18'))
    for face in shoe.data.polygons:
      if face.index//50<10:face.material_index=1
    trace(c,shoe,.81,BLACK)


def caps():
  c=part('AU','Toe')
  for k,j in LR:
    rows=[]
    for t in sweep(21):
      row=[]
      for s in sweep(36):
        a=3.24*(s-.5)
        f=lerp(82.1-9.41*abs(sin(a)),99.84,t)
        x,y,z=upper(j,f,a,1.42)
        row.append((x,y,z+1.12*ease(f,92.,99.84)))
      rows.append(row)
    toe=net(c,'Guard '+k,rows,paint('#514039','#362B26'),reverse=j<0,shoe=k)
    trace(c,toe,.631,BLACK)
    # Low scuff reinforcement on the front of the rocker.
    rows=[]
    for t in sweep(9):
      row=[]
      for s in sweep(24):
        x=2.*s-1.
        f=102.51-2.02*x*x
        top=953.+8.54*x*x
        y=lerp(top,965.+4.*x*x,t)
        row.append((j*(x_at(f)+x*(8.+6.*t)),y,f-2.4*(1.-t)**2))
      rows.append(row)
    net(c,'Snub '+k,rows,paint('#49392F',BLACK),reverse=j<0,shoe=k)
    # Rear cup over the heel. No pull loop in the original.
    rows=[]
    for t in sweep(24):
      row=[]
      for s in sweep(32):
        a=pi+(s-.5)*3.72
        h=cos(a)
        slope=abs(sin(a))**2
        u=89.3+lerp(27.36,27.98,t)*sin(a)
        y=lerp(911.+25.*slope+6.*shade(a-pi,.471),955.61+3.21*h,t)
        z=-19.+h*lerp(34.6,40.2,t)-13.*slope*(1.-t)**2
        row.append((j*u,y,z))
      rows.append(row)
    cup=net(c,'Cup '+k,rows,paint('#483B35','#2E221F'),reverse=j<0,shoe=k)
    trace(c,cup,.628,BLACK)


def side(j,m,f,y,offset=.95):
  w,high=UP(f)
  low=FLOOR(f)[1]+2.
  cosine=max(.0,min(.997,(low-y)/(low-high)))
  radius=w*(1.-cosine**(2./.946))**(.713*.5)
  x=x_at(f)+m*radius
  if f<19.:
    cap=27.92*max(0.,1.-((f+18.)/38.)**2)**.5
    x=90.6+m*max(cap,(x-90.6)*m)
  return j*(x+m*offset),y,f


def flashes():
  c=part('AV','Signal')
  # The descending point of the first mark faces the heel.
  paths=[
    [(-27.,934.,935.2),(-15.,936.,940.),(-4.,938.,946.),(1.,937.,948.)],
    [(5.,939.,949.),(18.,946.,954.),(35.,955.,962.),(52.,963.,964.)]]
  for k,j in LR:
    for m,tag in [(1.,'Out'),(-1.,'In')]:
      for n,data in enumerate(paths):
        line=Stroke(*data)
        rows=[]
        for t in sweep(7):
          row=[]
          for s in sweep(37):
            f=lerp(data[0][0],data[-1][0],s)
            h,bottom=line(f)
            y=lerp(h,bottom,t)
            row.append(side(j,m,f,y,2.47 if f<2. else 1.33))
          rows.append(row)
        net(c,tag+' flare '+str(n)+' '+k,rows,paint(FIRE,VARNISH),normal=(j*m,0.,0.),shoe=k)
    rows=[]
    for y,r,w in [(934.,38.79,.015),(944.,39.85,.24),(951.,40.49,.493),(954.,40.87,.673)]:
      rows.append([(j*(89.3+28.5*sin(pi+w*(2.*s-1.))),y,-19.+r*cos(pi+w*(2.*s-1.)))
                   for s in sweep(14)])
    net(c,'Heel mark '+k,rows,paint(FIRE,VARNISH),reverse=j<0,shoe=k)


def tongue():
  c=part('AW','Tongue')
  for k,j in LR:
    rows=[]
    for t in sweep(33):
      row=[]
      for s in sweep(26):
        a=(s-.5)*1.37
        f=lerp(4.+7.84*a*a,68.-3.11*a*a,t)
        x,y,z=upper(j,f,a,2.21+3.36*ease(t,.54,.0))
        row.append((x,y-11.3*ease(t,.16,.0),z))
      rows.append(row)
    tongue=net(c,'Tongue '+k,rows,paint('#514640','#332722'),reverse=j<0,shoe=k)
    trace(c,tongue,.79,BLACK)
    rows=[]
    for t in sweep(9):
      row=[]
      for s in sweep(11):
        a=(s-.5)*.48
        f=lerp(9.1+7.6*a*a,20.4,t)
        rate=(f-4.-7.84*a*a)/(64.-10.95*a*a)
        x,y,z=upper(j,f,a,2.831+3.36*ease(rate,.54,.0))
        row.append((x,y-11.3*ease(rate,.16,.0),z))
      rows.append(row)
    net(c,'Tongue tape '+k,rows,paint(FIRE,VARNISH),reverse=j<0,shoe=k)
