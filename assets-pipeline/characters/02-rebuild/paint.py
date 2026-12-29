"""Small nail beds and muscle accents projected onto Aoi's actual surfaces."""
from math import sin, pi
from mathutils import Vector

from atelier import UNIT, grid, paper, rail, spans, swatch


def nail(side,index,finger,sections):
  thumb = index == 0
  _,_,_,_,_,_,p,q,r,_ = sections
  y0,y1 = p[0]-1,r[0]-.6
  tag = finger.name+'.nail'
  paint = swatch('Peach','#ffd1a5','#da885f')
  rows = []
  for t in spans(7):
    y = y0 + (y1-y0)*t
    x,d,w,h,_ = rail(sections,y)
    half = (w if thumb else h)*(.33+.36*sin(pi*t)**.55)
    row = []
    for s in spans(5):
      offset = (2*s-1)*half
      if thumb:
        origin = paper(side*(x+offset),y,100)
        normal = Vector((0,-1,0))
      else:
        origin = paper(side*199,y,d-offset)
        normal = Vector((side,0,0))
      hit,point,n,_ = finger.ray_cast(origin,-normal)
      assert hit, (tag,t,s)
      row.append(point+n*UNIT*.22)
    rows.append(row)
  return grid(finger['part'],tag,rows,paint,reverse=side < 0)
