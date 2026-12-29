"""A single left-temple spring clip, with a graphite face and a silver bevel."""
import bpy
from mathutils import Vector
from atelier import FACE, geometry, portrait, swatch

N = Vector((.866,-.5,0)).normalized()
R = Vector((.5,.866,0)).normalized()


def gather():
  # The hair passes under the left clip rather than in front of its spring.
  centre = portrait(83,100,65)
  for obj in bpy.context.scene.objects:
    if obj.get('part','')[:3] not in ('02K','02P','02Q','02R'):
      continue
    for vert in obj.data.vertices:
      vec = (vert.co-centre)/FACE
      a,b,d = vec.dot(R),-vec.z,vec.dot(N)
      if d < -3:
        continue
      u = max(0,min(1,(51-abs(a))/30,(40-abs(b))/19))
      vert.co -= N*(.75*(d+3)*u*u*(3-2*u)*FACE)
    obj.data.update()


def plate(x,y,d):
  # Face of the curved spring follows the highest point of the tucked lock.
  x *= 1.14
  rise = 6.7 - .0035*x*x - .0009*(y-97)**2
  return portrait(83,y,65) + R*x*FACE + N*(rise+d)*FACE


def facet(group,name,coords,indices,mat):
  points = [plate(*p) for p in coords]
  def outward(f):
    a,b,c = [points[i] for i in f[:3]]
    return f if (b-a).cross(c-a).dot(N) > 0 else tuple(reversed(f))
  return geometry(group,name,points,[outward(f) for f in indices],mat)


def bolt():
  gather()
  group = '02W Lightning'
  edge = swatch('Black.enamel','#1d131d','#150d19')
  dark = swatch('Graphite','#36323a','#221a25')
  silver = swatch('Nickel','#a8a5a3','#564855')
  gleam = swatch('Edge.nickel','#efe4d6','#968592')
  vertices = [(-22,105,0),(-10,90,0),(21,79,0),(9,93,0),
              (22,93,0),(-19,123,0),(-9,104,0),(1,100,0)]
  facets = [(0,1,7),(1,2,7),(2,3,7),(3,4,7),(4,5,7),(5,6,7),(6,0,7)]
  facet(group,'Bolt.silhouette',vertices,facets,edge)
  facet(group,'Bolt.face',[
    (-17.5,102,1),(-8,92,1.1),(17,82,1),(6,97,1.1),
    (15.3,96.5,1),(-14.4,116.3,.85),(-5,101.3,1),(0,99,2.5)
  ],facets,dark)
  facet(group,'Bolt.ridge',[
    (-18,102,1.5),(-7,92.4,2.2),(16,83,1.8),(-6,95,2.5),
    (-15,116,1.35),(-1,100,2.7),(11,97,2.4),(2,101.3,2.5)
  ],[(0,1,3),(1,2,3),(4,5,7),(7,5,6)],silver)
  facet(group,'Bolt.glint',[
    (-13,97.8,2.6),(-7,92.4,2.55),(7,86.6,2.32),(-6,94.5,2.86)
  ],[(0,1,3),(1,2,3)],gleam)
  # The undercut crosses into the gathered hair at the spring.
  for j,(x,y,d) in enumerate(vertices[:7]):
    u,v,_ = vertices[(j+1)%7]
    geometry(group,'Bolt.seam.'+str(j),
             [plate(x,y,d),plate(u,v,d),plate(u,v,-6),plate(x,y,-6)],
             [(0,1,2,3),(3,2,1,0)],edge)
  rear = facet(group,'Bolt.back',[(x,y,-6) for x,y,d in vertices],facets,edge)
  for poly in rear.data.polygons:
    poly.flip()
