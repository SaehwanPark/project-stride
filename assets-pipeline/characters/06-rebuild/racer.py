"""Close-fitting sleeves, two outward racing stripes and ribbed cuffs."""
from math import pi,sin,cos,acos
from plumb import arm,bell,REACH
from raglan import cloth,DARK,LIME,PINE
from tracing import TAU,span,unit,BOTH,mix,ramp,border,weave,Rows
from colours import dye


def shell(j,a,y,extra=0.):
  elbow=bell(y-293.+sin(a)*3.-cos(a)*8.6,4.65)
  ripple=bell(y-285.-6.*cos(a),4.2)
  fold=.98*(elbow-.92*ripple)
  return arm(j,a,y,extra+1.43+fold+.33*bell(y-407,11))


def roll():
  c=unit('AK Sleeves')
  for k,j in BOTH:
    rows=[]
    for p in span(106):
      row=[]
      for s in span(72,True):
        a=s*TAU
        y=mix(168.1,408.4-4.81*sin(a),p)
        row.append(shell(j,a,y))
      rows.append(row)
    upper=weave(c,'Jade '+k,rows,dye(*PINE),flip=j<0,circ=True,arm=k)
    border(c,upper,.76,DARK)


def binding(j,a,y):
  notch=bell(y+4.81*sin(a)-400.63,.72)
  x,h,z=shell(j,a,y,1.1+notch*.72)
  return x,h,z


def cuff():
  c=unit('AL Cuffs')
  for k,j in BOTH:
    rows=[]
    ys=[(399.,-1.9),(399.35,-.22),(399.92,0.),(400.79,0.),(402.,0.),
        (407.,0.),(409.98,0.),(410.51,-1.74),(410.23,-3.91)]
    for y,d in ys:
      row=[]
      for p in span(68,True):
        a=p*TAU
        x,h,z=binding(j,a,y-4.81*sin(a))
        row.append((x+j*d*sin(a),h,z+d*cos(a)))
      rows.append(row)
    bands=[dye(*PINE),dye('#143721','#102E18')]
    wrist=weave(c,'Wrist '+k,rows,bands,circ=True,flip=j<0,arm=k,
                index=lambda i,j:int(i==2 or i>5))
    border(c,wrist,.46,DARK)


def edge(y,z,layer):
  lo,hi=0.,pi
  if layer(0.,y)[2]<z or layer(pi,y)[2]>z:
    return 0.
  for _ in range(19):
    a=(lo+hi)*.5
    if layer(a,y)[2]<z:
      hi=a
    else:
      lo=a
  return layer((lo+hi)*.5,y)[0]


def bridge(j,v,y):
  # Trace horizontal sections across the shoulder and over the deltoid.
  _,mid,_,d=REACH(y)
  z=mix(-9.38,mid,ramp(150.,178.,y))+v*mix(20.3,d+1.43,ramp(171.,182.,y))
  x=edge(y,z,cloth)
  if y>=168.1:
    x=max(x,edge(y,z,lambda a,y:shell(1,a,y)))
  assert x>0.,(y,z)
  return j*(x+.56),y,z


def piping(tag,sign):
  c=unit(tag+' Track')
  for k,j in BOTH:
    def cross(s):
      return sign*.438-.182*s
    widths=[-1.,-.55,0.,.55,1.]
    rows=[]
    for t in span(53,True):
      y=mix(151.1,182.,t)
      rows.append([bridge(j,cross(s)*(1+.24*bell(y-161.72,9.1)),y) for s in widths])
    for t in span(121,True):
      y=mix(182.,399.,t)
      row=[]
      for s in widths:
        a=acos(cross(s)*(1+.14*ramp(342.,397.,y)))
        row.append(shell(j,a,y-4.81*ramp(379.,399.,y)*sin(a),.56))
      rows.append(row)
    for y in [399.02,399.38,399.93,400.78,402.,407.,409.87]:
      row=[]
      for s in widths:
        a=acos(cross(s)*1.14)
        x,h,z=binding(j,a,y-4.81*sin(a))
        row.append((x+j*.31*sin(a),h,z+.31*cos(a)))
      rows.append(row)
    band=weave(c,tag+' stripe '+k,rows,[dye(*LIME),dye('#90AE1D')],
               flip=j<0,index=lambda i,j:int(i==177),arm=k)
