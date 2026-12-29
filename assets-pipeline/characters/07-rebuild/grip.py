"""Local hand coordinates turn slightly inward at the fingertips.

Across increases toward the little finger, lift toward the back of the hand.
Each ray has its own curved rest line and two flexion landmarks.
"""
from math import cos,sin,pi
from mountain import LR,FULL,Stroke,sweep,shade,lerp,part,net,trace
from ridge import DAY,LINE,SUN
from midsun import paint

PALM=Stroke((453.,.5,.0,14.,11.5),(462.,0.,.6,15.4,11.9),
            (475.,-1.2,1.9,18.,11.74),(488.,-.3,2.2,21.,11.23),
            (498.,.63,2.31,21.36,9.92),(504.,.89,2.61,20.66,8.16),
            (509.,.69,2.12,17.72,6.28),(514.,-1.,.97,10.34,3.08),
            (515.,.0,.2,3.2,.3))


def pt(j,w,y,d):
  return j*(155.54+.353*w+.9356*d),y,4.+.353*d-.9356*w


def palm(j,y,a,extra=0.):
  center,level,width,rad=PALM(y)
  across=center-(width+extra)*cos(a)
  lift=level+(rad+extra)*sin(a)
  lift-=3.14*shade(y-482.,14.)*shade(across+11.,6.61)*max(-sin(a),0.)
  return pt(j,across,y,lift)


def hands():
  c=part('Z','Palm')
  for k,j in LR:
    rows=[[palm(j,y,FULL*t) for t in sweep(38,True)]
      for y in [lerp(453.,515.,s) for s in sweep(32)]]
    obj=net(c,'Palm '+k,rows,paint(DAY,SUN),ring=True,reverse=j<0,grip=k)
    trace(c,obj,.63,LINE)


# Finger name, base, intermediate and distal landmarks and tip.
RAYS={
  'Thumb':((471.,-9.,-3.,6.42),(488.,-18.,-6.1,8.61),(504.,-26.,-10.,6.31),(526.,-32.,-11.,5.77)),
  'Index':((496.,-13.96,2.62,6.22),(525.,-15.89,2.71,5.2),(539.,-15.65,-3.6,4.42),(550.,-15.,-8.42,4.1)),
  'Middle':((499.,-3.41,3.86,6.44),(529.,-4.63,3.46,5.48),(545.,-4.64,-3.92,4.48),(559.,-4.23,-10.68,4.17)),
  'Ring':((499.,7.,3.56,5.98),(527.,6.4,2.48,5.14),(542.,6.32,-4.,4.47),(554.,5.93,-11.13,3.91)),
  'Little':((496.,16.42,2.21,5.41),(518.,17.2,1.7,4.76),(532.,17.,-4.24,3.87),(543.,16.1,-11.78,3.35))
}


def ray(name):
  first,middle,last,tip=RAYS[name]
  y,w,d,r=tip
  return Stroke(first,middle,last,(y-4.,w,d+1.8,r),(y-1.29,w,d+.41,.766*r),
                (y,w,d,.061))


def axis(j,name,y):
  w,d,r=ray(name)(y)
  return pt(j,w,y,d)


def pad(j,name,line,y,a,grow=0.):
  w,d,r=line(y)
  across=w-(r+grow)*cos(a)
  lift=d+(r*1.054+grow)*sin(a)
  return pt(j,across,y,lift)


def fingers():
  c=part('ZA','Knuckles')
  for name,points in RAYS.items():
    line=ray(name)
    for k,j in LR:
      rows=[]
      for t in sweep(31):
        y=lerp(points[0][0],points[-1][0],1.-(1.-t)**1.57)
        rows.append([pad(j,name,line,y,FULL*s) for s in sweep(20,True)])
      ob=net(c,name+' '+k,rows,paint(DAY,SUN),ring=True,reverse=j<0,grip=k,ray=name)
      trace(c,ob,.462,LINE)


def nails():
  c=part('ZB','Nails')
  for k,j in LR:
    for name,knuckles in RAYS.items():
      line=ray(name)
      end=knuckles[-1][0]
      block=[]
      span=9.74 if name=='Thumb' else 7.26
      for t in sweep(9):
        y=end-2.36-span*(1.-t)
        w=.76*(.017+sin(pi*t)**.284)
        a=1.3 if name=='Thumb' else 1.57
        block.append([pad(j,name,line,y,a+w*(2.*s-1.),.164) for s in sweep(12)])
      net(c,'Tip '+name+' '+k,block,paint('#FFD7BB','#E69A77'),reverse=j<0,grip=k,ray=name)
      if name=='Thumb':continue
      for i in (1,2):
        seam=[]
        for t in (-1.,0.,1.):
          edge=[]
          for s in sweep(11):
            f=sin(s*pi)
            y=knuckles[i][0]+.71*(f-.61)+t*.32*f
            edge.append(pad(j,name,line,y,3.82+1.66*s,.146))
          seam.append(edge)
        net(c,f'Line {i} {name} '+k,seam,paint('#DE8C65','#AC5F41'),
            reverse=j<0,grip=k,ray=name)
