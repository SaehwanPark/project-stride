"""S1 and S2. Individual knee socks, rising diagonally on the outside."""
from math import pi,sin,cos,tau
from leg08 import limb
from last08 import foot
from grid08 import group,lining,fabric,steps,gate,spot,mix,BOTH
from tint08 import cell,tints,rgb


def at(j,a,t,ease=.0):
  lift=.93*spot(t-889.+4.*cos(a),4.2)
  x,d=limb(a,t,1.45+lift+ease)
  sx,sy,sz=foot(a,t)
  slope=gate(t,896.,922.)
  return j*mix(x,sx,slope),mix(t,sy,slope),mix(d,sz,slope)


def top(a):
  return 717.86-10.51*sin(a)+7.71*cos(a)**2-1.47*cos(a)


def draw_leg(k,j):
  tone='Plum' if k=='L' else 'White'
  c=group('S1'+k,tone+' sock')
  if k=='L':knit,deep,glint='#521832','#310E24','#782747'
  else:knit,deep,glint='#F3DFE5','#BEA7B4','#FFFAF6'
  wool,shadow,bright=map(rgb,[knit,deep,glint])
  rows=[]
  day=[]
  night=[]
  for v in steps(76):
    edge=[]
    for u in steps(66,False):
      a=tau*u
      t=mix(top(a),934.,v)
      edge.append(at(j,a,t))
      line=spot(sin(a)-.51,.26)*spot(t-775.,47.)
      day.append(mix(wool,bright,line*.472))
      night.append(mix(shadow,wool,line*.265))
    rows.append(edge)
  body=fabric(c,tone+' knit',rows,cell(knit,deep,'wash'),loop=True,inside=j<0,side08=k)
  tints(body,day,night)
  lining(c,body,.811)


def draw():draw_leg('L',1)


def welt():
  for k,j in BOTH:
    c=group('S2'+k,'Ribbing '+k)
    rib=[]
    for v,bias in ((.0,-2.63),(-.24,-.64),(.0,.53),(1.52,.79),(4.2,.63),(5.86,.03)):
      rib.append([at(j,a,top(a)+v,bias) for a in (tau*u for u in steps(66,False))])
    tone=cell('#571A35','#310D20') if k=='L' else cell('#F6E2E5','#B599AA')
    fabric(c,'Welt '+k,rib,tone,inside=j<0,loop=True,side08=k)


def path(a,j):
  s=sin(a)
  f=cos(a)
  swing=1.-s*s
  y=766.08-42.73*s-6.27*swing
  y-=gate(f,.0,1.)*(7.12 if j<0 else 1.)
  half=(5.72+4.53*swing)*(.76 if j<0 else .972)
  return y,half


def pink():
  for k,j in BOTH:
    c=group('S3'+k,'Diagonal '+k)
    dart=[]
    for v in steps(12):
      row=[]
      for u in steps(86,False):
        a=tau*u
        t,h=path(a,j)
        row.append(at(j,a,t+(v*2.-1.)*h,.597))
      dart.append(row)
    fabric(c,'Ribbon '+k,dart,cell('#F62875','#AB134D'),loop=True,inside=j<0,side08=k)


def mint():
  c=group('S4','Mint flash R')
  dart=[]
  for v in steps(7):
    line=[]
    for u in steps(59):
      a=mix(-.723,1.915,u)
      t,h=path(a,-1)
      w=5.41*(.008+gate(u,.0,.375)*gate(u,1.,.867))
      line.append(at(-1,a,t+h+3.91+w*v,.647))
    dart.append(line)
  fabric(c,'Mint R',dart,cell('#37C9CF','#219CA7'),inside=True,side08='R')
