"""03. White cuff rises laterally on both calves and has no blue upper line."""
from math import pi,sin
from drafting import SIDE,along,drawing,ease,mix,outline,part,pigment,surface
from jersey import edge
from legs import contour


def ankle(t,v,j):
  oblique=sin(t)*j
  start=770.9-22.7*oblique
  if v<.22:
    height=start+(25.6+2.5*oblique)*v/.22
  else:
    height=mix(start+25.6+2.5*oblique,922,(v-.22)/.78)
  adjust=.98+.31*ease(815,869,height)+.31*ease(807,771,height)
  adjust+=.32*ease(865,890,height)*sin(.32*height+.17*sin(t))
  return contour(height,t,j,adjust)


def socks():
  for side,j in SIDE.items():
    g=part(('03F01' if j>0 else '03F02')+' Cuff '+side)
    rows=[[ankle(i*pi/30,v,j) for i in range(60)] for v in along(50)]
    ob=surface(g,'Stocking.'+side,rows,pigment('#2A4CAB','#132D6F'),True,
               zone='stocking',side=side)
    ob.data.materials.append(pigment('#FBFAFF','#C6CFE5'))
    for poly in ob.data.polygons:
      if poly.index<11*60:
        poly.material_index=1
    outline(g,ob,.59)
    for index in (0,11):
      edge(g,'Selvedge.'+side+str(index),rows[index],.434,
           '#65708A' if index==0 else '#1C3869',zone='stocking',side=side)
