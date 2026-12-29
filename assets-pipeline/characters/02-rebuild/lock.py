"""Hand-laid locks in Aoi's face units, with shaped ridges and painted facets."""
from math import cos, pi, sin, sqrt
from mathutils import Vector

from atelier import FACE, grid, portrait, rail, shell, spans, swatch

# pigment, shade, dark return, rim and reflection
DYES = {
  'wine': ('#782024','#4b111d','#50121c','#962625','#bd3727'),
  'red': ('#aa2c23','#741724','#741623','#d34529','#f06432'),
  'copper': ('#c73c2b','#94202a','#8e2023','#ea562d','#ff9147'),
  'lit': ('#d74929','#a32a23','#952124','#f56832','#ffae58'),
}


def section(keys,t):
  def center(time):
    pos = min(1,max(0,time))*(len(keys)-1)
    i = min(len(keys)-2,int(pos))
    u = pos-i
    a,b,c,d = [portrait(*keys[max(0,min(len(keys)-1,j))][1:4]) for j in range(i-1,i+3)]
    return b.lerp(c,u*u*(3-2*u)) + .5*u*(1-u)*((c-a)*(1-u)-(d-b)*u)
  _,_,_,w,d,nx,ny,na = rail(keys,t)
  along = (center(min(1,t+.003))-center(max(0,t-.003))).normalized()
  outward = Vector((nx,-na,-ny))
  across = outward.cross(along).normalized()
  normal = along.cross(across).normalized()
  assert normal.length > .95
  return center(t), across*w*FACE, normal*d*FACE


def face(sec,u,extra=0):
  center, across, high = sec
  return center + u*across + high*sqrt(max(0,1-u*u)) + high.normalized()*extra*FACE


def streak(group,name,keys,marks,mat):
  rows = []
  for t in spans(24):
    time = marks[0][0] + (marks[-1][0]-marks[0][0])*t
    sec = section(keys,time)
    a,b = rail(marks,time)
    rows.append([face(sec,a+(b-a)*s,.48) for s in spans(5)])
  return grid(group,name,rows,mat)


def lock(group,name,points,dye,*,shine=(),width=1.2,res=32):
  """Each row supplies centre (x, y, forward), two radii and an outward vector."""
  keys = [(i/(len(points)-1),*p) for i,p in enumerate(points)]
  rows = []
  for t in spans(res):
    center, across, high = section(keys,t)
    rows.append([center + across*sin(a*pi/9) + high*cos(a*pi/9) for a in range(-9,9)])
  base,shadow,under,rim,glare = DYES[dye]
  ob = grid(group,name,rows,swatch('Bob.'+dye,base,shadow),wrap=True,close=True)
  ob.data.materials.append(swatch('Bob.inner.'+dye,under,'#53151e'))
  ob.data.materials.append(swatch('Bob.light.'+dye,rim,base))
  for poly in ob.data.polygons:
    i,j = divmod(poly.index,18)
    if j <= 4 or j >= 13:
      poly.material_index = 1
    elif j == 5 and res*.12 < i < res*.87:
      poly.material_index = 2
  edge = shell(ob, width*FACE, '#551221')
  for vert, base_point in zip(edge.data.vertices,ob.data.vertices):
    remaining = (res - vert.index//18)/3.5
    if remaining < 1:
      vert.co = base_point.co.lerp(vert.co, max(.2, remaining))
  edge.data.update()
  assets = [ob,edge]
  for i,marks in enumerate(shine):
    gel = swatch('Bob.gleam.'+dye,glare,rim)
    assets.append(streak(group, name+'.gleam'+str(i+1),keys,marks,gel))
  if name in ('Torch.upper','Torch.long','Flick.front','Lift.outer','Fan.centre'):
    low = [(.19,-.63,-.62),(.41,-.87,-.51),(.63,-.88,-.59),
           (.77,-.76,-.56),(.95,-.54,-.51)]
    shaded = swatch('Bob.umber','#8a201d','#671625')
    assets.append(streak(group,name+'.undertone',keys,low,shaded))
  if name in ('Crest.high','Kick.upper','Flick.front','Part.side','Lift.crest','Torch.long'):
    brush = [(.12,.61,.63),(.26,.32,.62),(.37,.31,.56),
             (.41,.32,.51),(.55,.37,.39)]
    light = swatch('Bob.lustre','#ffab5e','#ef6834')
    assets.append(streak(group,name+'.lustre',keys,brush,light))
  for item in assets:
    item['lock'] = name
    item['root'] = list(portrait(*points[0][:3]))
    item['tip'] = list(portrait(*points[-1][:3]))
    item['guide'] = [v for p in points for v in portrait(*p[:3])]
  return ob
