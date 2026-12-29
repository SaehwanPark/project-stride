"""Re-cut only the light reflected on Mina's existing hair.

The layer hugs each individual blade. Front and rear locks reach the
highlight at comparable heights, independent of their differing lengths.
Leave the actual lock, hairline, ink and deformation paths untouched.
"""
from math import cos,floor,pi,sin
import bpy
from drafting import UNIT,along,drawing,ease,mix,pigment,surface


def on_lock(lock,t,u):
  # The outer half of the original 16-sided contour is ordered from
  # -4 through zero (the ridge of a strand) to +4.
  verts=lock.data.vertices
  assert len(verts)%16==0
  k=max(0,min(len(verts)//16-1.00001,t))
  a,b=floor(k),floor(u)
  def at(i):
    p=verts[i*16+b%16]
    q=verts[i*16+(b+1)%16]
    return (p.co.lerp(q.co,u-b),p.normal.lerp(q.normal,u-b))
  (p,n),(q,m)=at(a),at(a+1)
  normal=n.lerp(m,k-a).normalized()
  return drawing(p.lerp(q,k-a)+normal*UNIT*.165)


def level(lock,t,u):
  x,y,d=on_lock(lock,t,u)
  bend=.048*x+1.73*sin(x*.089+.014*d)+1.09*sin(d*.091)
  return y-(39.42+bend+.022*d)


def arc(lock,u):
  a=0
  b=len(lock.data.vertices)//16-1
  for _ in range(14):
    mid=(a+b)/2
    if level(lock,mid,u)<0:
      a=mid
    else:
      b=mid
  return (a+b)/2


def refit(ob,index):
  lock=bpy.data.objects[ob['mark']]
  lateral=lock.name.startswith('Fan.')
  count=len(lock.data.vertices)//16-1
  if lateral:
    mid=ob.data.vertices[len(ob.data.vertices)//2].co
    peak=min(range(count+1),key=lambda i:(lock.data.vertices[i*16].co-mid).length)
  principal=peak if lateral else arc(lock,0)
  broad=lock.name.startswith(('Brow.','Arch.','Side.'))
  ribbon=[[] for _ in range(17)]
  for q in along(36):
    u=mix(-1.43,1.6,q) if lateral else mix(-3.09,3.23,q)
    center=peak if lateral else mix(arc(lock,u),principal,.25 if broad else .19)
    if lateral:
      center+=.87*sin(q*pi-.23)
      span=(3.26+.51*cos(index))*sin(pi*q)**.81
    else:
      # The high side softens and the low side extends with the strand.
      near=on_lock(lock,center-.28,u)[1]
      far=on_lock(lock,center+.28,u)[1]
      scale=.56/max(.61,far-near)
      center+=scale*(1.14*sin(pi*q+.41*index)+1.32*cos(index*1.57)+2.41*(.5-q))
      span=scale*(9.6+2.8*cos(index*2.6))*(.26+.74*sin(q*pi)**.74)
    for i,p in enumerate(ribbon):
      t=center+span*mix(-.86,1.14,i/16)
      p.append(on_lock(lock,t,u))
  palette=[
    ('#28466D','#1B3454'),('#2B4F78','#203E61'),('#305885','#264670'),
    ('#345F8C','#294E79'),('#3E6D99','#2A567B'),('#497CA9','#315B85'),
    ('#5086B0','#34618B'),('#568DB7','#356499')]
  patch=surface(ob.users_collection[0],ob.name+'.new',ribbon,pigment(*palette[0]))
  for colors in palette[1:]:
    patch.data.materials.append(pigment(*colors))
  for f in patch.data.polygons:
    row,column=divmod(f.index,36)
    length=sin(pi*(column+.5)/36)
    value=(1-abs((row-7.5)/8.1))**1.16
    attenuation=.61 if lateral else .93+.07*cos(index)
    f.material_index=min(7,int(9.66*value*(.39+.61*length**.49)*attenuation))
  old=ob.data
  ob.data=patch.data
  bpy.data.objects.remove(patch,do_unlink=True)
  bpy.data.meshes.remove(old)
  ob.data.name=ob.name


def reflected():
  glints=sorted((o for o in bpy.context.scene.objects if o.name.endswith('.spark')),
                key=lambda o:o.name)
  for i,ob in enumerate(glints):
    refit(ob,i)
  print('HIGHLIGHTS',len(glints),[o.name for o in glints])
