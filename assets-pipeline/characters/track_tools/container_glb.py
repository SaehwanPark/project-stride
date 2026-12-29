"""Small glTF 2.0 container for the individual race rigs. No mesh simplification."""
import json
import struct
from pathlib import Path
import numpy as np


def padded(data,pad=b'\0'):
  return data+pad*((-len(data))%4)


def block(kind,data):
  return struct.pack('<I4s',len(data),kind)+data


class Package:
  def __init__(self,actor,meta):
    self.bytes=bytearray()
    self.json={
      'asset':{'version':'2.0','generator':'STRIDE / Blender rig delivery'},
      'scene':0,'scenes':[{'name':'Race','extras':meta,'nodes':[0]}],
      'nodes':[{'name':actor,'children':[]}],'meshes':[],
      'materials':[{'name':'Pigment','pbrMetallicRoughness':{
        'metallicFactor':0,'roughnessFactor':1}}],
      'accessors':[],'bufferViews':[],'animations':[],
    }

  def stream(self,values,width,*,dtype='f4',bounds=False,unit=False,target=None):
    a=np.ascontiguousarray(values,dtype='<'+dtype).reshape((-1,width))
    assert len(a) and np.isfinite(a).all()
    raw=a.tobytes()
    views=self.json['bufferViews']
    spec={'buffer':0,'byteOffset':len(self.bytes),'byteLength':len(raw)}
    if target:
      spec['target']=target
    views.append(spec)
    self.bytes.extend(padded(raw))
    accessor={'bufferView':len(views)-1,'count':len(a),
              'componentType':{'f4':5126,'u4':5125,'u2':5123,'u1':5121}[dtype],
              'type':{1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4',16:'MAT4'}[width]}
    if unit:
      accessor['normalized']=True
    if bounds:
      accessor.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    dst=self.json['accessors']
    dst.append(accessor)
    return len(dst)-1

  def animation(self,name,duration,frames):
    anim={'name':name,'channels':[],'samplers':[]}
    self.json['animations'].append(anim)
    t=self.stream(np.linspace(0,duration,frames),1,bounds=True)
    def write(index,path,data):
      width={'rotation':4,'translation':3,'weights':1}[path]
      output=self.stream(data,width)
      i=len(anim['samplers'])
      anim['samplers'].append({'input':t,'output':output,'interpolation':'LINEAR'})
      anim['channels'].append({'sampler':i,'target':{'node':index,'path':path}})
    return write

  def save(self,path):
    self.json['buffers']=[{'byteLength':len(self.bytes)}]
    header=padded(json.dumps(self.json,separators=(',',':'),allow_nan=False).encode(),b' ')
    body=block(b'JSON',header)+block(b'BIN\0',self.bytes)
    Path(path).write_bytes(struct.pack('<4sII',b'glTF',2,len(body)+12)+body)
