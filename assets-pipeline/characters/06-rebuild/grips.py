"""Each support sample is the centre vertex of a real octagonal rubber pad."""
from math import sin,cos
from tracing import BOTH,TAU,unit,border,span,build,cast,SOLE
from colours import dye
from last import SOLE as PLAN,tread,GUM

# Paired pads at heel, load point and toe. Supplemental grips staggered
# to either side of the two water channels.
LOAD=[('Heel',-11.42,10.86,4.59,867.74),
      ('Ball',65.67,15.41,5.17,SOLE),
      ('Tip',91.44,11.16,4.31,865.21)]
SIDE=[(-22.56,0.,3.43),(.14,-12.91,4.26),(1.68,12.82,3.91),
      (13.72,-13.09,3.81),(15.9,10.42,4.46),(31.23,-12.01,3.72),
      (33.29,14.83,3.13),(44.57,-14.62,4.14),(47.17,17.23,3.78),
      (55.01,-5.67,3.96),(57.83,-18.27,3.64),(57.86,19.43,3.44),
      (78.11,-17.52,4.23),(77.14,-5.85,4.42),(77.24,16.81,4.09),
      (96.84,1.87,3.74)]


def pad(c,k,j,name,z,dx,r,base=None):
  mid,w,_,_,_=PLAN(z)
  x=mid+dx
  _,face=tread(z,dx/w)
  floor=base if base else face+2.51
  rows=[]
  n=12
  for spread,y in [(.89,face-1.82),(1.01,face+.41),(.87,floor-.56),
                   (.72,floor),(.19,floor)]:
    row=[]
    for t in span(n,True):
      angle=TAU*t
      radius=r*spread*(1.+.039*cos(4*angle))
      row.append((j*(x+radius*sin(angle)),y,z+radius*cos(angle)*.863))
    rows.append(row)
  points=[p for row in rows for p in row]+[(j*x,floor,z)]
  faces=[]
  for i in range(4):
    for h in range(n):
      u=i*n+h
      v=i*n+(h+1)%n
      faces.append((u,u+n,v+n,v))
  faces.extend((n*4+h,n*5,n*4+(h+1)%n) for h in range(n))
  item=build(c,name+' '+k,points,faces if j>0 else [f[::-1] for f in faces],
             [dye('#00857F','#006461'),dye('#09ADA0','#00918B')],
             [0]*(n*3)+[1]*(n*2),shoe=k,rubber=True)
  if base:
    item['soleIndex']=n*5
    item['contact']=name+k
    print('CONTACT',name+k,tuple(cast(item.data.vertices[n*5].co)))
  border(c,item,.238,GUM)


def anchors():
  c=unit('AY Support')
  for k,j in BOTH:
    for end,z,w,r,floor in LOAD:
      for tag,d in [('Medial',-1),('Lateral',1)]:
        pad(c,k,j,end+tag,z,w*d,r,floor)


def studs():
  c=unit('AZ Drain')
  for k,j in BOTH:
    for i,(z,x,r) in enumerate(SIDE):
      pad(c,k,j,f'Pod{i}',z,x,r)
