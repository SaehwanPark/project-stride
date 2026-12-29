"""03. A short, separately trimmed translucent panel at either hip."""
from math import cos,pi,sin
from drafting import Curve,SIDE,along,ease,mix,part,pigment,surface
from jersey import edge
from shorts import hem,panel


def shorts_detail():
  g=part('03W09 Hems')
  for side,j in SIDE.items():
    rows=[]
    for v in along(5):
      row=[]
      for i in range(84):
        t=pi*2*i/84-pi/2
        row.append(panel(hem(t)-8+8*v,t,j,.78))
      rows.append(row)
    surface(g,'Running hem.'+side,rows,pigment('#243562','#1C2A49'),True,
            flip=j<0,zone='shorts')
    for top in (True,False):
      edge(g,('Lockstitch.' if top else 'Closed edge.')+side,rows[0 if top else -1],
           .47,'#0D1734',zone='shorts')
    edge(g,'Raised welt.'+side,[panel(392+119*k,1.31,j,1) for k in along(32)],
         .48,'#192845',False,zone='shorts')
  for rear in (True,False):
    t=pi*1.5 if rear else -pi/2
    points=[]
    for u in along(38):
      y=mix(385 if rear else 410.5,465,u)
      x,_,d=panel(y,t,1)
      points.append((0,y,d+(-1 if rear else 1)*.36))
    edge(g,'Back rise' if rear else 'Front rise',points,.54,'#15233F',False,zone='shorts')


SCALLOP=Curve([(0,511.6),(.19,502.6),(.32,495),(.51,482.6),(.68,490.6),
               (.82,505.1),(1,515.6)])


RUN=Curve([
  (386,59.5,22.1,65,56.41,-22.85),
  (394,64.6,28,74.1,60.64,-35.45),
  (407,65.52,38.55,81.5,61.23,-44.81),
  (423,66.41,48.88,89.29,62.1,-52.78),
  (443,69.21,54.63,96.48,63.87,-59.74),
  (461,71.44,57.69,100.83,65.23,-59.36),
  (481,73.91,57.07,106.26,66.7,-54.61),
  (498,75.44,55.05,107.95,67.62,-50.34),
  (516,77.19,51.62,109.11,68.8,-46.57)
])


def cloth(u,v,j,offset=0):
  y=mix(386.82+3.81*cos(pi*u),SCALLOP(u)[0],v)
  front,lead,outer,back,trail=RUN(y)
  width=mix(front,back,u)
  flare=sin(pi*u)**.92
  wave=sin(6.52*pi*u+.31*v)*ease(389,490,y)*flare
  x=mix(width,outer,flare)+wave*3.9
  d=mix(lead,trail,.5*(u+.5-.5*cos(pi*u)))+1.5*wave
  return j*(x+offset*flare),y,d+offset*cos(pi*u)


def loose(j):
  side='L' if j>0 else 'R'
  g=part(('03W10' if j>0 else '03W11')+' Veil '+side)
  meta=dict(zone='veil',side=side)
  rows=[[cloth(u,v,j) for u in along(46)] for v in along(34)]
  for reverse in [False,True]:
    token=('Front face.' if not reverse else 'Back face.')+side
    ob=surface(g,token,rows,pigment('#93C0FF','#426DA6',opacity=.45),
               flip=(j<0)!=reverse,**meta)
    ob['ribs']=[x for i in along(4) for k in along(4) for x in cloth(i,k,j)]
    ob.data.materials.append(pigment('#B6DFFF','#68ABC9',opacity=.52))
    ob.data.materials.append(pigment('#678FE4','#315586',opacity=.41))
    for face in ob.data.polygons:
      i=face.index%46
      face.material_index=1 if i in (6,7,29,30,31) else 2 if i in (11,12,13,36,37) else 0
  # Narrow satin ribbons on the cut edge, with broad lintel below.
  for i in [0,1]:
    edge(g,('Leading.' if i==0 else 'Trailing.')+side,
         [cloth(i,v,j,.11) for v in along(39)],1.09,pigment('#4DDCEF','#268BB8'),False,**meta)
  rows=[[cloth(u,v,j,.2) for u in along(51)] for v in [.961,.974,.991,1]]
  for reverse in [False,True]:
    surface(g,'Fly.'+side+str(reverse),rows,pigment('#52D5E9','#1890B4'),
            flip=(j<0)!=reverse,**meta)
  edge(g,'Lip.'+side,rows[-1],.64,'#166691',False,**meta)
