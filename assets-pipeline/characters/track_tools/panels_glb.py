"""One primitive per logical garment, head region or shoe, split at pigment seams."""
from collections import defaultdict
import numpy as np
from .skeleton_glb import curves

ARRAY=34962


def rgb(code):
  srgb=np.array([int(code[i:i+2],16)/255 for i in (1,3,5)])
  return np.where(srgb<.04045,srgb/12.92,((srgb+.055)/1.055)**2.4)


def read(data,attr,n=3,dtype='f'):
  values=np.empty(len(data)*n,dtype=dtype)
  data.foreach_get(attr,values)
  return values.reshape((-1,n))


def axes(data):
  return data[:,[0,2,1]]*np.array([1,1,-1],dtype='f')


def corners(mesh):
  triangles=mesh.loop_triangles
  v=read(triangles,'vertices',dtype='i')
  if len(mesh.materials)==1:
    return np.arange(len(mesh.vertices)),np.zeros(len(mesh.vertices),dtype='i'),v
  faces=read(triangles,'polygon_index',1,'i')
  paint=read(mesh.polygons,'material_index',1,'i').ravel()[faces]
  count=len(mesh.vertices)
  joined,indices=np.unique(v+count*paint,return_inverse=True)
  return joined%count,joined//count,indices.reshape((-1,3))


def skin(ob,joints):
  palette={g.index:joints[g.name] for g in ob.vertex_groups}
  raw=np.zeros((len(ob.data.vertices),4),dtype='f')
  links=np.zeros_like(raw,dtype='B' if len(joints)<256 else 'H')
  for v in ob.data.vertices:
    for i,g in enumerate(v.groups):
      raw[v.index,i]=g.weight
      links[v.index,i]=palette[g.group]
  total=raw.sum(axis=1,keepdims=True)
  assert np.min(total)>.99 and np.max(total)<1.01,ob.name
  return links,raw/total


def morph_set(objects):
  result={}
  for ob in objects:
    keys=ob.data.shape_keys
    if not keys:
      continue
    anim=keys.animation_data
    actions=curves(anim.action) if anim and anim.action else {}
    for key in list(keys.key_blocks)[1:]:
      result.setdefault(key.name,None)
      if not result[key.name]:
        result[key.name]=actions.get(key.path_from_id('value'),{}).get(0)
  return dict(sorted(result.items()))


def geometry(objects,joints,sole,blend=False):
  buffers=defaultdict(list)
  targets=morph_set(objects)
  size=0
  for ob in objects:
    mesh=ob.data
    ids,mats,tri=corners(mesh)
    coords=read(mesh.vertices,'co')
    normals=read(mesh.vertices,'normal')[ids]
    normals[np.linalg.norm(normals,axis=1)<.1]=(0,-1,0)
    links,weights=skin(ob,joints)
    pigment=np.array([rgb(m['paint']) for m in mesh.materials])[mats]
    shade=np.array([rgb(m['shade']) for m in mesh.materials])[mats]
    if 'Satin' in mesh.color_attributes:
      # Blender stores the authored hair and folded fabric ramps in linear RGB.
      bright=mesh.color_attributes['Satin']
      dark=mesh.color_attributes['SatinDark']
      assert bright.domain==dark.domain=='POINT',ob.name
      pigment=read(bright.data,'color',4)[ids,:3]
      shade=read(dark.data,'color',4)[ids,:3]
      for ink in (pigment,shade):
        assert np.min(ink)>=0 and np.max(ink)<=1,ob.name
    uv=np.zeros((len(ids),2),dtype='f')
    if 'FaceLight' in mesh.color_attributes:
      uv[:,0]=read(mesh.color_attributes['FaceLight'].data,'color',4)[ids,0]
    if sole(ob):
      uv[:]=(.5,1)
    buffers['POSITION'].append(axes(coords[ids]))
    buffers['NORMAL'].append(axes(normals))
    buffers['JOINTS_0'].append(links[ids])
    buffers['WEIGHTS_0'].append(weights[ids])
    buffers['COLOR_0'].append(pigment)
    if blend:
      buffers['opacity'].append(np.array([m['opacity'] for m in mesh.materials])[mats])
    buffers['_SHADE'].append(shade)
    buffers['TEXCOORD_0'].append(uv)
    buffers['INDEX'].append(tri+size)
    for target in targets:
      key=mesh.shape_keys.key_blocks.get(target) if mesh.shape_keys else None
      delta=axes((read(key.data,'co')-coords)[ids]) if key else np.zeros((len(ids),3),dtype='f')
      buffers['morph:'+target].append(delta)
    size+=len(ids)
  return {key:np.concatenate(data) for key,data in buffers.items()},targets


def compact_weights(weights):
  data=np.rint(weights*65535).astype('i')
  error=65535-data.sum(axis=1)
  data[np.arange(len(weights)),weights.argmax(axis=1)]+=error
  return data


def panel(dst,name,objects,joints,sole,marks=None,*,material=0):
  blend=dst.json['materials'][material].get('alphaMode')=='BLEND'
  data,keys=geometry(objects,joints,sole,blend)
  add=dst.stream
  count=len(data['POSITION'])
  def color(tag):
    # Four shorts keep each attribute aligned. Only the fabric carries opacity.
    rgba=np.ones((count,4))
    rgba[:,:3]=data[tag]
    if blend and tag=='COLOR_0':
      assert np.all((data['opacity']>=0) & (data['opacity']<=1))
      rgba[:,3]=data['opacity']
    return add(np.rint(rgba*65535),4,dtype='u2',unit=True,target=ARRAY)
  attrs={
    'POSITION':add(data['POSITION'],3,bounds=True,target=ARRAY),
    'NORMAL':add(data['NORMAL'],3,target=ARRAY),
    'TEXCOORD_0':add(data['TEXCOORD_0'],2,target=ARRAY),
    'COLOR_0':color('COLOR_0'),'_SHADE':color('_SHADE'),
    'JOINTS_0':add(data['JOINTS_0'],4,dtype='u1' if len(joints)<256 else 'u2',target=ARRAY),
    'WEIGHTS_0':add(compact_weights(data['WEIGHTS_0']),4,dtype='u2',unit=True,target=ARRAY),
  }
  indices=add(data['INDEX'],1,dtype='u2' if count<65535 else 'u4',target=34963)
  primitive={'attributes':attrs,'indices':indices,'material':material}
  mesh={'name':name,'primitives':[primitive]}
  if keys:
    mesh['weights']=[0.]*len(keys)
    mesh['extras']={'targetNames':list(keys)}
    primitive['targets']=[{'POSITION':add(data['morph:'+key],3,bounds=True,target=ARRAY)}
                          for key in keys]
  node={'mesh':len(dst.json['meshes']),'skin':0,'name':name}
  if marks:
    node['extras']=marks(data)
  node_id=len(dst.json['nodes'])
  dst.json['meshes'].append(mesh)
  dst.json['nodes'].append(node)
  dst.json['scenes'][0]['nodes'].append(node_id)
  print('SURFACE',name,count,len(keys))
  return node_id,keys
