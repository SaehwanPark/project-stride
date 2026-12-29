"""Round braided edging, shoelaces and fabric piping on paths given in metres."""
from math import cos, pi, sin

from atelier import UNIT, grid, shell


def cord(group,name,path,radius,mat,*,loop=False,line=None,sides=9):
  points = [path[0]]
  for p in path[1:]:
    if (p-points[-1]).length > UNIT*.035:
      points.append(p)
  if loop and (points[0]-points[-1]).length < UNIT*.035:
    points.pop()
  rows = []
  normal = (points[1]-points[0]).orthogonal().normalized()
  for i,p in enumerate(points):
    prev = points[i-1] if loop or i else p
    end = points[(i+1)%len(points)] if loop or i+1<len(points) else p
    along = (end-prev).normalized()
    across = normal.cross(along).normalized()
    normal = along.cross(across).normalized()
    assert normal.length>.99,(name,i)
    rows.append([p+UNIT*radius*(across*sin(j*2*pi/sides)+normal*cos(j*2*pi/sides))
                 for j in range(sides)])
  if loop:
    rows.append(rows[0])
  ob = grid(group,name,rows,mat,wrap=True,close=not loop)
  if line:
    shell(ob,UNIT*line,'#5b1423')
  return ob
