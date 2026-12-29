"""Sewn tongue, round eyelets, woven strips and two turned loops."""
from math import cos,pi,sin
from drafting import Curve,SIDE,along,ease,mix,outline,part,pigment,surface
from jersey import edge
from upper import last,ARCH,WHITE,SHADE,PIPING

TONGUE=Curve([
  (0,69,2.4,894.8,9.6),(.07,69.04,9.45,896,11.14),(.16,69.23,14.1,901.2,15.95),
  (.25,69.81,14.26,907.42,20.67),(.44,70.25,15.73,915.92,29.74),
  (.66,70.36,19.14,928.55,45.86),(.85,70.08,20.14,936.83,57.28),
  (1,69.71,19.4,943.42,65.79)
])


def under(v,u,j,extra=0):
  x,w,y,d=TONGUE(v)
  curve=u*u*mix(2.44,5.86,v)*ease(-.02,.13,v)
  return j*(x+w*u),y+curve-.72*extra,d-curve*.38+.69*extra


def tabs():
  for side,j in SIDE.items():
    g=part(('03F19' if j>0 else '03F20')+' Tongue '+side)
    rows=[[under(v,2*u-1,j) for u in along(23)] for v in along(42)]
    surface(g,'Tongue.'+side,rows,pigment(WHITE,SHADE),flip=j<0,zone='shoe',side=side)
    surface(g,'Tongue back.'+side,rows,pigment('#BFC8DE','#62728E'),
            flip=j>0,zone='shoe',side=side)
    lip=[r[0] for r in rows[::-1]]+rows[0][1:]+[r[-1] for r in rows[1:]]
    edge(g,'Eye stay.'+side,lip,.74,'#8797B4',False,zone='shoe',side=side)
    for k in [-1,1]:
      stitches=[]
      for v in along(30):
        d=mix(20,75.2,v)
        a=mix(.74,.91,v)
        stitches.append(last(d,k*a,j,.31))
      edge(g,'Toe box.'+side+str(k),stitches,.45,'#A5B4CB',False,zone='shoe',side=side)


def flat(g,label,rows,j,side):
  surface(g,label,rows,pigment(WHITE,'#C3CDE1'),flip=j<0,zone='shoe',side=side)
  surface(g,label+'.back',rows,pigment('#A3B0C8','#627598'),flip=j>0,zone='shoe',side=side)
  for k in [0,-1]:
    edge(g,label+'.thread.'+str(k),rows[k],.36,'#5A6F90',False,zone='shoe',side=side)


def lace():
  for side,j in SIDE.items():
    g=part(('03F21' if j>0 else '03F22')+' Laces '+side)
    for k in range(4):
      level=.32+k*.157
      for hand in [-1,1]:
        rows=[]
        for v in along(5):
          row=[]
          for u in along(27):
            across=(2*u-1)*.982
            t=level+hand*.069*across+(v-.5)*.066+.036*across**2
            row.append(under(t,across,j,1.25+.55*hand+1.37*sin(pi*v)))
          rows.append(row)
        flat(g,'Tie.'+side+str(k)+str(hand),rows,j,side)
    base=[[under(.854+.058*v+.027*(2*u-1)**2,1.008*(2*u-1),j,1.01+1.22*sin(pi*v))
           for u in along(26)] for v in along(5)]
    flat(g,'First.'+side,base,j,side)
    for i in range(5):
      for k in [1,-1]:
        path=[]
        for t in range(19):
          a=2*pi*t/19
          path.append(under((.286+i*.153)+.045*cos(a),k*(.968+.104*sin(a)),j,.44))
        edge(g,'Grommet.'+side+str(i)+str(k),path,.58,'#7989AA',zone='shoe',side=side)


def bow():
  for side,j in SIDE.items():
    g=part(('03F23' if j>0 else '03F24')+' Bow '+side)
    for k in (-1,1):
      loop=Curve([(0,1.41,907.1,25.78),(.21,9.48,907.1,23.92),
                  (.42,18.11,910.9,24.8),(.56,20.34,917.54,25.68),
                  (.68,16.71,917.7,26.06),(.84,9.81,912.75,26.3),
                  (1,2.17,910.8,27.76)])
      path=[]
      for u in along(34):
        x,y,d=loop(u)
        path.append((j*(69.86+k*x),y+k*1.15*u,d))
      ob=edge(g,'Loop.'+side+str(k),path,2.126,pigment(WHITE,SHADE),False,
              zone='shoe',side=side)
      outline(g,ob,.42,PIPING)
    rows=[]
    for v in along(10):
      row=[]
      for k in range(24):
        a=2*pi*k/24
        row.append((j*(69.86+(4.34-.47*sin(pi*v))*sin(a)),904.81+9.15*v,
                    26.8+(3.98-.36*sin(pi*v))*cos(a)))
      rows.append(row)
    knot=surface(g,'Loop knot.'+side,rows,pigment(WHITE,SHADE),True,True,
                 flip=j<0,zone='shoe',side=side)
    outline(g,knot,.49,PIPING)


def vamp():
  for side,j in SIDE.items():
    g=part(('03F25' if j>0 else '03F26')+' Vamp '+side)
    rows=[]
    for v in along(12):
      row=[]
      for u in along(32):
        t=mix(-1.36,1.36,u)
        d=85.2-12.14*t*t+v*(9.41+6.48*t*t)
        row.append(last(min(93.9,d),t,j,.65))
      rows.append(row)
    surface(g,'Apron.'+side,rows,pigment(WHITE,SHADE),flip=j<0,zone='shoe',side=side)
    edge(g,'Toe seam.'+side,rows[0],.33,'#A5B2C9',False,zone='shoe',side=side)
    # Small woven openings near the toe.
    for n in range(4):
      for k in range(-6+n,7-n):
        def eyelet(t,v):
          a=(k+.31*(n%2))*.112+.022*t
          d=67.3+n*4.17+1.13*v+.33*t
          return last(d,a,j,.44)
        coords=[[eyelet(u,v) for u in (-1,1)] for v in (-1,1)]
        surface(g,'Mesh.'+side+str(n)+'.'+str(k),coords,'#BFCAE0',
                flip=j<0,zone='shoe',side=side)
