"""D9. White heel and toe reinforcements above the midsole."""
from math import tau,sin,cos,pi
from grid08 import group,fabric,lining,mix,gate,spot,steps,Rail,BOTH
from tint08 import cell
from vamp08 import shape


def draw():
  for k,j in BOTH:
    c=group('D9'+k,'Overlays '+k)
    for side,label in [(1,'Outer'),(-1,'Medial')]:
      for heel,name in [(True,' counter'),(False,' toe')]:
        sheet=[]
        for v in steps(12):
          row=[]
          for s in steps(43):
            if heel:
              d=mix(-31.34,18.08,s)
              start=.34+.53*gate(d,-22.,18.)
            else:
              d=mix(74.,118.7,s)
              start=.91-.42*gate(d,74.,114.)
            x,t,z=shape(side,mix(start,1.,v),d,.61)
            row.append((j*x,t,z))
          sheet.append(row)
        patch=fabric(c,label+name+' '+k,sheet,cell('#F8E5E9','#D2ADB6'),
                     inside=j*side>0,shoe=k)
        lining(c,patch,.374,'#93566C')
        line=[]
        for v in [.084,.121]:
          edge=[]
          for s in steps(43):
            if heel:
              d=mix(-31.27,18.08,s)
              start=.34+.53*gate(d,-22.,18.)
            else:
              d=mix(74.,118.7,s)
              start=.91-.42*gate(d,74.,114.)
            x,t,z=shape(side,mix(start,1.,v),d,.832)
            edge.append((j*x,t,z))
          line.append(edge)
        fabric(c,label+name+' stitch '+k,line,cell('#DEB8C7','#B98998'),
               inside=j*side>0,shoe=k)


# Target height and tape thickness in side view. Both sides meet along
# the apex of the heel cap rather than floating in front of it.
FLASH=Rail((-31.,913.,5.97),(-27.,918.46,6.02),(-19.,927.11,5.87),
           (-9.,933.74,5.68),(5.,940.59,6.67),(19.,946.91,9.29),
           (30.,951.52,9.91),(39.,955.39,7.32),(48.,960.28,2.41),(51.,962.12,.086))


def height(d,row):
  t,w=FLASH(d)
  return t+w*(row-.5)


def wrap(side,d,t):
  lo,hi=.0,1.
  for _ in range(13):
    v=(lo+hi)*.5
    x,y,z=shape(side,v,d,1.217)
    if y<t:lo=v
    else:hi=v
  return x,y,z


def heel_start(row):
  lo,hi=-30.5,-27.
  for _ in range(20):
    d=(lo+hi)*.5
    if shape(1,.0,d,1.217)[1]>height(d,row):lo=d
    else:hi=d
  return d


def ribbon():
  for k,j in BOTH:
    c=group('D10'+k,'Fuchsia sweep '+k)
    for side,title in [(1,'Lateral'),(-1,'Medial')]:
      rows=[]
      for r in steps(9):
        start=heel_start(r)
        line=[]
        for u in steps(80):
          d=mix(start,51.,u**1.697)
          x,t,z=wrap(side,d,height(d,r))
          line.append((j*x,t,z))
        rows.append(line)
      fabric(c,title+' flash '+k,rows,cell('#F42875','#BF184E'),
             inside=j*side>0,shoe=k)
