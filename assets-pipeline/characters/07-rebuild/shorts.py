"""Two layers. The two lateral hems can move separately from the liner."""
from math import sin,cos,pi
from mountain import LR,FULL,sweep,ease,shade,lerp,Stroke,part,net,trace
from grades import inner
from midsun import paint,hues,tone
from cotton import CORD,BROWN,DARK,HEMMED,cream,orange

LINER='#60392A'
CACAO='#40241C'


def tight(j,t,s,d=0.):
  end=561.+4.11*cos(2.*pi*s)+1.3*sin(pi*s)
  y=lerp(382.,end,t)
  u,v,f=inner(j,y,s,d)
  return u,v,f


def liner():
  c=part('AF','Liner')
  day,night=map(tone,(LINER,CACAO))
  for k,j in LR:
    rows=[]
    pigment=[]
    for t in sweep(52):
      ring=[]
      for s in sweep(64):
        ring.append(tight(j,t,s))
        fold=shade(s-.233,.08)+.8*shade(s-.716,.11)
        pigment.append((day*(.681+.36*ease(t,.696,.81)+.186*fold),night*(.957+.131*fold)))
      rows.append(ring)
    inner_short=net(c,'Liner '+k,rows,paint(LINER,CACAO,'wash'),reverse=j<0,liner=k)
    trace(c,inner_short,.889,CORD)
    hues(inner_short,pigment)
    rows=[]
    for t,d in [(.963,.0),(.971,.744),(.996,.71),(1.,.11),(1.,-1.5)]:
      rows.append([tight(j,t,s,d) for s in sweep(64)])
    seam=net(c,'Low hem '+k,rows,paint('#573324','#392118'),reverse=j<0,liner=k)
    trace(c,seam,.51,'#331D16')


def waist(a,t,d=0.):
  h,s=cos(a),sin(a)
  w=lerp(76.3,84.2,t)+d
  center=lerp(11.44,8.21,t)
  y=lerp(368.4,396.,t)+h*lerp(4.1,9.11,t)
  depth=lerp(64.,68.4,t) if h>=0. else lerp(57.9,64.1,t)
  return w*s,y,center+(depth+d)*h


def belt():
  c=part('AG','Cuff')
  rows=[]
  for t,d in [(0.,-4.61),(.0,.19),(.04,.91),(.126,.87),(.5,.0),
              (.85,.84),(.974,.91),(1.,.61),(.988,-4.18)]:
    rows.append([waist(s*FULL,t,d) for s in sweep(78,True)])
  cuff=net(c,'Cocoa',rows,paint(BROWN,DARK),ring=True,belt=True)
  trace(c,cuff,1.18,'#381B11')
  for tag,t in [('Upper',.118),('Lower',.926)]:
    rows=[[waist(s*FULL,t+r,1.21) for s in sweep(78,True)] for r in [-.01,.01]]
    net(c,tag+' thread',rows,paint('#844529','#533022'),ring=True,belt=True)


# Distance in from the side seam, height, rise of the binding measured on profile.
TURN=Stroke((0.,437.,11.),(.025,462.,16.),(.052,482.,13.),(.105,497.,9.3),
            (.17,507.1,6.19),(.25,511.,6.),(.407,516.8,6.),(.5,518.3,6.))


def depth(s,y):
  w=abs(s-.5)
  spread=ease(y,402.,478.)
  side=shade(w,.116)
  creases=shade(y-498.+159.*s,4.8)*ease(s,.372,.221)*ease(s,.019,.186)
  creases+=shade(y-485.+106.*(1.-s),6.)*shade(1.-s-.114,.083)
  gathered=.84*sin(103.*s+1.26*shade(y-422.,51.))*ease(y,432.,401.)
  d=3.4+spread*(3.6+side*5.33)+gathered+2.1*shade(y-457.,18.)*side
  return d-2.21*creases,creases


def drape(j,s,y,offset=0.):
  d,_=depth(s,y)
  # Retain a single arch at the waistband, release at the inside of the leg.
  u,v,f=inner(1,y,s)
  a=(s-.5)*pi
  seam=ease(y,415.,484.)
  arc=cos(a*(1.+seam))
  hem=d+offset
  x=u+max(arc,0.)*hem+min(arc,0.)*min(u*.8,1.54+.57*offset)
  z=f-sin(a*(1.+seam))*hem
  return j*x,v,z


def edge(s):
  y,w=TURN(abs(s-.5))
  return y-2.8*ease(s,.5,.77),w


def shell():
  c=part('AH','Mandarin')
  orange,umber=map(tone,('#FF7316','#BB3910'))
  for k,j in LR:
    rows=[]
    colours=[]
    for t in sweep(37):
      row=[]
      for s in sweep(88):
        limit,_=edge(s)
        y=lerp(384.,limit,t)
        row.append(drape(j,s,y))
        _,fold=depth(s,y)
        gathers=shade(sin(54.*s-.009*y),.284)*ease(y,425.,403.)
        color=lerp(orange,umber,.63*fold+.33*gathers+.231*ease(y,421.,397.))
        colours.append((color,lerp(umber,color,.31+.28*shade(min(s,1.-s),.093))))
      rows.append(row)
    layer=net(c,'Mandarin '+k,rows,paint('#FF7316','#BB3910','wash'),
              reverse=j<0,fly=k)
    trace(c,layer,.963,HEMMED)
    hues(layer,colours)


def piping():
  c=part('AI','Vanilla trim')
  for k,j in LR:
    rows=[]
    for t,offset in [(0.,.44),(.13,1.01),(.64,1.33),(1.,1.05),(1.12,.39),(1.12,-1.25)]:
      row=[]
      for s in sweep(112):
        limit,rim=edge(s)
        row.append(drape(j,s,limit-(1.-t)*rim,offset))
      rows.append(row)
    binding=net(c,'Binding '+k,rows,cream(),reverse=j<0,fly=k)
    trace(c,binding,.64,HEMMED)
    rows=[]
    for t in sweep(27):
      row=[]
      for h in sweep(6):
        s=.5+(2.*h-1.)*(.012-.003*t)
        y=lerp(388.,edge(s)[0],t)
        row.append(drape(j,s,y,1.22+.27*sin(h*pi)))
      rows.append(row)
    net(c,'Hip edge '+k,rows,cream(),reverse=j<0,fly=k)
