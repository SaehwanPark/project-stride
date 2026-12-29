"""Mina. A curved last independent of the underside and the ankle cuff."""
from math import acos,cos,pi,sin
from drafting import Curve,SIDE,along,ease,mix,outline,part,pigment,surface
from jersey import edge
from rubber import power

WHITE='#FCFBFF'
MESH='#EEF0FA'
SHADE='#BDCAE0'
PIPING='#495981'
TEAL='#45D7EB'

# Fore-aft position, transverse centre and width, crown and bed.
ARCH=Curve([
  (-49.52,67,1.23,937.6,949.12),(-47,67,10.3,920.9,953.5),
  (-41,67,17.94,910,956.9),(-32,67.3,21.5,910.3,960.34),
  (-21,67.14,22.78,914,962.34),(-11,67.16,23.41,918.72,962.02),
  (0,67.77,22.79,918,961.33),(11,69.5,21.56,914.6,960.43),
  (21,70.23,22.74,912.91,964.96),(35,70.95,26.23,924.21,968.95),
  (50,70.81,29.24,936.13,972.18),(64,69.41,29.93,943.01,971.88),
  (77,67.44,27,948.03,969.6),(86,65.88,21.27,950.36,967.26),
  (92,63.51,13.55,952.11,964.23),(94.2,62.9,2.05,954.8,959.8),
])


def last(d,t,j,r=0):
  x,w,high,low=ARCH(d)
  a=power(sin(t),.86)
  b=power(cos(t),.83)
  return j*(x+(w+r)*a),mix(high,low,.5-.5*b)-r*b,d


def shoes():
  for side,j in SIDE.items():
    g=part(('03F13' if j>0 else '03F14')+' Upper '+side)
    rows=[[last(mix(-49.52,94.2,v),pi*i/27,j) for i in range(54)] for v in along(73)]
    ob=surface(g,'Trainer.'+side,rows,pigment(MESH,SHADE),True,True,flip=j<0,
               zone='shoe',side=side)
    outline(g,ob,.59,PIPING)


def quarter(t,j,pad=0):
  side=sin(t)
  c=cos(t)
  x=j*(67.38+(20.07+pad)*side+max(0,c)*1.4)
  d=-11+(30.28+pad)*c
  y=923.86-16*max(0,-c)**3-11*max(0,c)**3+.76*side
  return x,y,d


def padding():
  for side,j in SIDE.items():
    g=part(('03F15' if j>0 else '03F16')+' Padding '+side)
    coords=[quarter(i*pi/38,j) for i in range(76)]
    ob=edge(g,'Ankle roll.'+side,coords,3.32,pigment(WHITE,SHADE),zone='shoe',side=side)
    outline(g,ob,.55,PIPING)
    top=[quarter(i*pi/38,j,-2.6) for i in range(76)]
    rows=[top,[(x,y+9,d) for x,y,d in top],[(x,y+17,d) for x,y,d in top]]
    surface(g,'Footbed.'+side,rows,pigment('#50618D','#27395D'),True,
            flip=j==1,zone='shoe',side=side)
    for v in [-1,1]:
      area=[quarter(v*(.76+2.38*u),j,1.61) for u in along(32)]
      edge(g,'Quarter edge.'+side+str(v),[(x,y+3.31,d) for x,y,d in area],
           .48,'#7280A5',False,zone='shoe',side=side)


def trim():
  stripe=Curve([(-48.67,923.11,930.12),(-43,922.65,929),(-33,927.63,936.52),
                (-21,937.71,946.1),(-8,946.77,952.9),(9,956.52,961.93),
                (24,961.64,965.6),(38,963.53,966.99),(59,964.97,965.1)])
  for side,j in SIDE.items():
    g=part(('03F17' if j>0 else '03F18')+' Tape '+side)
    for k in [-1,1]:
      rows=[]
      for u in along(65):
        d=mix(-48.67,59,u)
        a,b=stripe(d)
        x,w,hi,lo=ARCH(d)
        row=[]
        for v in along(8):
          t=1-2*(mix(a,b,v)-hi)/(lo-hi)
          angle=acos(power(max(-1,min(1,t)),1/.83))
          row.append(last(d,k*angle,j,1.33))
        rows.append(row)
      ob=surface(g,'Wrap.'+side+str(k),rows,pigment(TEAL,'#209FBE'),
                 flip=k*j<0,zone='shoe',side=side)
      for i in (0,-1):
        edge(g,'Tape lock.'+side+str(k)+str(i),[row[i] for row in rows],
             .34,'#2B8BB0',False,zone='shoe',side=side)
    loop=Curve([(0,916.92,-48,6.25),(.25,919.6,-49.02,6.6),(.5,925.46,-50.23,7.27),
                (.8,939,-50.6,7.41),(1,954.88,-49.66,6.42)])
    rows=[]
    for v in along(28):
      y,d,w=loop(v)
      rows.append([(j*(67+u*w),y+.92*u*u,d+1.15*u*u) for u in (2*q-1 for q in along(10))])
    surface(g,'Heel tab.'+side,rows,pigment(TEAL,'#25A9C9'),
            flip=j>0,zone='shoe',side=side)
    for k in [0,-1]:
      edge(g,'Tab seam.'+side+str(k),[r[k] for r in rows],.43,
           '#34759B',False,zone='shoe',side=side)
