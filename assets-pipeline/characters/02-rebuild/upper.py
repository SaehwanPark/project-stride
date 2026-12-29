"""Armhole loops for Aoi, measured from S32's front and left views."""
from math import cos, exp, pi, sin
import bmesh

from atelier import UNIT, geometry, paper, rail, shell, swatch

# y, breadth radius, anterior and posterior distances from S32's ear vertical
CAGE = [
  (116,17,26,-14),(127,22,32,-15),(143,21.4,29,-17),
  (158,21.1,25,-20),(164,22,24.4,-22),(170,28,24.5,-25),
  (176,40,25,-28),(182,55,27.4,-31),(188,63,31,-34),
  (201,68,40,-37),(218,68,56,-38),(235,67,72,-38),
  (251,66,85,-35),(261,65,88,-31),(271,64,87,-27),
  (282,62,82,-21),(293,60,77,-14),(309,56,76,-6),
]
LEVELS = [116,122,130,138,144,151,156,160,164,167,170,173,176,179,
          182,185,189,195,202,210,219,229,239,248,256,263,268,272,
          278,286,296,309]
R0,R1 = LEVELS.index(182),LEVELS.index(268)


def fabric():
  return swatch('Practice.red','#92404b','#602332')


def dermis():
  return swatch('Warm.skin','#ffb27a','#c06844')


def profile(y,t):
  w,f,b = rail(CAGE,y)
  c,s = cos(t), sin(t)
  ahead = (f+b)/2 + (f-b)*c/2
  # sternomastoid pair to the medial ends of the clavicles
  if c>0:
    ridge = abs(s*w) - (9.4+(178-y)*.29)
    ahead += 2.1 * exp(-(ridge/4.7)**2 - ((y-164)/24)**2)
    collar = 184.4 + 1.7*sin(abs(s)*pi) + 4*exp(-(s/.23)**2)
    ahead += 2.8*exp(-((y-collar)/3.7)**2)*abs(s)**.38
    ahead -= 2.9*exp(-(s/.2)**2 - ((y-186)/7.4)**2)
  else:
    ahead -= 2.5*exp(-((abs(s)-.62)/.19)**2 - ((y-207)/24)**2)
  return paper(w*s,y,ahead)


def window(q):
  if q <= 6:
    return R0, 16-q
  if q <= 18:
    return R0+(q-6),10
  if q <= 30:
    return R1,10+q-18
  if q <= 42:
    return R1-q+30,22
  return R0,22-q+42


def base():
  verts = [profile(y,i*pi/32) for y in LEVELS for i in range(64)]
  tiles = []
  for j in range(len(LEVELS)-1):
    for i in range(64):
      if R0 <= j < R1 and (10 <= i < 22 or 42 <= i < 54):
        continue
      a,b = j*64+i, j*64+(i+1)%64
      tiles.append((a,a+64,b+64,b))
  tiles.extend([tuple(range(64)),tuple(reversed(range(len(verts)-64,len(verts))))])
  return verts,tiles


def polish(obj,steps=1):
  mesh = obj.data
  bm = bmesh.new()
  bm.from_mesh(mesh)
  bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
  bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
  bm.to_mesh(mesh)
  bm.free()
  mesh.update()
  if steps:
    import bpy
    mod = obj.modifiers.new('Contours','SUBSURF')
    mod.levels = steps
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=mod.name)
  mesh.update()
  return obj


def torso(sleeve=None):
  verts,tiles = base()
  panel = len(tiles)
  if sleeve:
    for side in (-1,1):
      prev = [r*64+(side*i)%64 for r,i in map(window,range(48))]
      for row in sleeve(side):
        seq = list(range(len(verts),len(verts)+48))
        verts.extend(row)
        for q in range(48):
          t = (q+1)%48
          tiles.append((prev[q],prev[t],seq[t],seq[q]))
        prev = seq
      tiles.append(tuple(prev))
  ob = geometry('02A1 Shoulders','Aoi.upper',verts,tiles,dermis())
  ob.data.materials.append(fabric())
  for p in ob.data.polygons[:panel]:
    if 980-p.center.z/UNIT > 191:
      p.material_index = 1
  polish(ob)
  shell(ob, UNIT*.87, '#6c2320')
