"""Aki's drafting units. Pixel positions relative to the front and side views.

s points to the athlete's left, t increases down the drawing, d points ahead.
The centre of her face is column 237, the rear neckline sits at 587 in profile.
Both soles land at line 985.
"""
from pathlib import Path
from math import tau,sin,cos,exp,copysign
from bisect import bisect
from mathutils import Vector
import bpy

BASE=Path(__file__).resolve().parent
PX=.00170
BOTH=(('L',1),('R',-1))


def world(v):
  s,t,d=v
  return PX*Vector((s,-d,985.-t))


def paper(co):
  return (co.x/PX,985.-co.z/PX,-co.y/PX)


def direction(s,t,d):
  return Vector((s,-d,-t))


def fraction(x):
  return max(.0,min(x,1.))


def mix(p,q,m):
  return (1.-m)*p+m*q


def gate(x,lo,hi):
  v=fraction((x-lo)/(hi-lo))
  return v*v*(3.-2.*v)


def spot(x,w):
  return exp(-(x/w)**2)


def steps(n,end=True):
  return (i/n for i in range(n+int(end)))


def power(x,e):
  return copysign(abs(x)**e,x)


class Rail:
  """Shape-preserving cubic interpolation through measured sections.

  Use a limited difference at a corner and a one-sided slope at each end.
  """
  def __init__(self,*rows):
    assert len(rows)>1
    x,*axes=zip(*rows,strict=True)
    self.x=x
    self.table=[]
    intervals=[b-a for a,b in zip(x,x[1:])]
    assert min(intervals)>0
    for y in axes:
      slope=[(b-a)/h for a,b,h in zip(y,y[1:],intervals)]
      g=[slope[0]]
      for i,(a,b) in enumerate(zip(slope,slope[1:])):
        h,k=intervals[i:i+2]
        estimate=abs((k*a+h*b)/(h+k))
        g.append(.0 if a*b<=0 else copysign(min(2.*abs(a),2.*abs(b),estimate),a))
      g.append(slope[-1])
      self.table.append((y,g))

  def __call__(self,t):
    k=max(0,min(len(self.x)-2,bisect(self.x,t)-1))
    h=self.x[k+1]-self.x[k]
    a=fraction((t-self.x[k])/h)
    b=1.-a
    result=[]
    for row,g in self.table:
      p,q=row[k:k+2]
      first=p+h*g[k]/3.
      last=q-h*g[k+1]/3.
      result.append(p*b**3+3.*a*b*(first*b+last*a)+q*a**3)
    return tuple(result)

  def sample(self,n):
    return [self(mix(self.x[0],self.x[-1],p)) for p in steps(n)]


def group(code,label):
  block=bpy.data.collections.new('08'+code+' '+label)
  bpy.context.scene.collection.children.link(block)
  return block


def solid(block,label,coords,faces,colours,**info):
  assert label not in bpy.data.objects,label
  mesh=bpy.data.meshes.new(label)
  mesh.from_pydata(coords,[],faces,shade_flat=False)
  for colour in colours:mesh.materials.append(colour)
  mesh.update()
  ob=bpy.data.objects.new(label,mesh)
  block.objects.link(ob)
  ob['piece']=block.name[2:].split(' ')[0]
  for k,v in info.items():ob[k]=v
  return ob


def fabric(block,label,rows,ink,*,loop=False,inside=False,aim=None,**info):
  columns=len(rows[0])
  assert columns>1 and all(len(row)==columns for row in rows),label
  coords=[world(p) for row in rows for p in row]
  faces=[]
  for i in range(1,len(rows)):
    for j in range(columns if loop else columns-1):
      a=i*columns+j
      b=i*columns+((j+1)%columns)
      faces.append((a-columns,a,b,b-columns))
  if aim:
    normal=Vector()
    for a,b,c,_ in faces:normal+=(coords[b]-coords[a]).cross(coords[c]-coords[a])
    inside=normal.dot(direction(*aim))<0.
  if inside:faces=[tuple(reversed(p)) for p in faces]
  return solid(block,label,coords,faces,ink if isinstance(ink,list) else [ink],**info)


def lining(block,ob,radius,colour='#301129'):
  from tint08 import cell
  data=ob.data
  pts=[]
  for v in data.vertices:
    size=radius(*paper(v.co)) if callable(radius) else radius
    pts.append(v.co+PX*size*v.normal)
  return solid(block,ob.name+' Edge',pts,[tuple(reversed(p.vertices[:])) for p in data.polygons],
               [cell(colour)],original=ob.name)
