"""Paint analytic seams on Mina's own pieces before posing."""
import bpy
from math import floor,pi,sin
from track_tools.bind import blend,mix,paint
from drafting import drawing,ease
from structure import fibre_keys,hair_id,xyz


def source(ob):
  return bpy.data.objects[ob['ink']] if ob.get('ink') else ob


def rigid(name):
  return {name:1}


def axis(q,path):
  best=(1e7,0)
  for k,(a,b) in enumerate(zip(path,path[1:])):
    length=b-a
    f=min(1,max(0,(q-a).dot(length)/length.length_squared))
    best=min(best,((q-a-f*length).length_squared,k+f))
  return best[1]


def link(names,d):
  i=max(0,min(floor(d),len(names)-2))
  return mix(names[i],names[i+1],max(0,min(1,d-i)))


def loose(lock,pts,bounds,q):
  d=axis(q,pts)
  keys=['Head']+[hair_id(lock)+str(i) for i in range(3)]
  t=sum(ease(j-.98,j+.68,d) for j in bounds[:-1])
  return link(keys,t)


def veil(side,y,d):
  # Across a fold, restrict influence to two neighbouring ribs. The
  # complete hem and its stitching use the same map as the outer layer.
  v=max(0,min(1,(y-389)/116))
  a=34+23*ease(0,.61,v)
  b=-32-26*ease(0,.54,v)+11*ease(.62,1,v)
  w=min(4,max(0,4*(a-d)/(a-b)))
  i=min(3,floor(w))
  def strip(k):
    names=['Pelvis']+['Veil'+str(k)+str(n)+side for n in range(4)]
    end=511.6+1.2*k-31.6*sin(pi*k/4)
    along=(y-389)/(end-389)
    return link(names,max(0,min(4,4*along+.34))*ease(389,405,y))
  return blend(strip(i),strip(i+1),w-i)


def arm(layout,side,x,y):
  if y<265:
    join=.46*ease(47,86,x)+.83*ease(180,234,y)
    return layout.arc('Upper'+side,join)
  if y<411:
    return layout.arc('Lower'+side,ease(285,355,y))
  return layout.arc('Hand'+side,ease(439,467,y))


def jersey(side,x,y):
  if y>=328:
    return mix('Pelvis','Core',ease(385,328,y))
  if y>=255:
    return mix('Core','Rib',ease(328,255,y))
  # Clavicle collides first with the sleeve edge. Move both together.
  spread=ease(14,66,x)*ease(263,212,y)
  if y<132:
    return mix('Head','Neck',ease(99,137,y))
  shoulder=mix('Rib','Shoulder'+side,spread)
  return blend(shoulder,rigid('Neck'),ease(182,139,y)*ease(49,17,x))


def trouser(layout,side,x,y,d):
  if y>571:
    return layout.arc('Shin'+side,ease(591,689,y))
  # Leave a shared saddle under the centre seam at the split.
  upper=ease(404,494,y)
  joint=ease(0,22,x)+ease(455,492,y)
  return layout.arc('Thigh'+side,min(1,joint)*upper)


def gait(layout,z,side,y,d):
  if z=='shoe':
    return mix('Foot'+side,'Toe'+side,ease(40,72,d))
  if y<861:
    return rigid('Shin'+side)
  return layout.arc('Foot'+side,ease(868,923,y))


def binder(layout,chains,ob):
  base=source(ob)
  zone=base.get('zone')
  chain=base.get('chain')
  if not zone:
    if chain:
      pts,ids=chains[chain]
      if base.name==chain:
        def by_ring(v):
          k=v.index//16
          t=10*k/(len(base.data.vertices)//16-1)
          return link(['Head']+[hair_id(chain)+str(i) for i in range(3)],
                      sum(ease(j-.98,j+.68,t) for j in ids[:-1]))
        return by_ring
      return lambda v:loose(chain,pts,ids,v.co)
    return lambda v:rigid('Head')
  side=base.get('side')
  if zone=='digit':
    path=xyz(base['joints'])
    names=['Hand'+side]+[base['digit']+str(i)+side for i in range(3)]
    return lambda v:link(names,max(0,axis(v.co,path)+.46))
  def weights(v):
    q=base.data.vertices[v.index].co if base!=ob else v.co
    x,y,d=drawing(q)
    which=side or ('L' if x>=0 else 'R')
    x=abs(x)
    if zone in ('leg','shorts'):
      if y>710:
        return rigid('Shin'+which)
      return trouser(layout,which,x,y,d)
    if zone=='veil':
      return veil(which,y,d)
    if zone in ('arm','palm'):
      return arm(layout,which,x,y)
    if zone=='watch':
      return rigid('LowerL')
    if zone in ('tank','collar'):
      return jersey(which,x,y)
    if zone in ('stocking','shoe'):
      return gait(layout,zone,which,y,d)
    raise KeyError(zone)
  return weights


def assign(layout,rig):
  chains={n:(pts,b) for n,pts,b in fibre_keys()}
  objects=tuple(o for o in bpy.context.scene.objects if o.type=='MESH')
  for ob in objects:
    paint(ob,rig,binder(layout,chains,ob))
  print('PAINT',len(objects),'CHAINS',len(chains))
