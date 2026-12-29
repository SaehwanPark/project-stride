"""S163. Static assembly. Keep the face part names for expression targets."""
import sys
from pathlib import Path
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from rack08 import verify,load,store,page,entrypoint,prepare
from grid08 import paper
import wear08,seat08


def index(label):
  obs=[o for o in bpy.context.scene.objects if 'bundle08' not in o]
  names={}
  for ob in obs:
    code=ob['piece']
    new=ob.name if label=='face' else code+' '+ob.name.removesuffix('.001')
    assert new==ob.name or not bpy.data.objects.get(new),new
    names[ob.name]=new
    ob['bundle08']=label
    if label=='shoe':ob['shoe']=code[-1]
  for ob in obs:
    ob.name=names[ob.name]
    if 'original' in ob:
      ob['original']=names[ob['original']]
      assert len(ob.data.vertices)==len(bpy.data.objects[ob['original']].data.vertices)
  print('BUNDLE',label,len(set(o['piece'] for o in obs)),len(obs))


def assemble():
  prepare()
  for n,label in enumerate(['face','hair','body','kit','shoe'],158):
    if label=='body':
      wear08.fit(wear08.EXCLUDE)
    else:
      verify(n)
      load(label)
    index(label)
  seat08.fit()
  import finish08
  finish08.apply()
  parts=bpy.context.scene.objects
  assert not any(ob.get('practice') for ob in parts)
  assert not any(ob['piece'] in wear08.EXCLUDE for ob in parts)
  assert all(ob.type=='MESH' and len(ob.data.vertices)>0 for ob in parts)
  rubber={ob['contact']:ob for ob in parts if ob.get('contact') and ob.get('rubber')}
  assert len(rubber)==12
  for key,m in sorted(rubber.items()):
    print('LAND',key,[round(x,4) for x in paper(m.data.vertices[m['soleIndex']].co)])
  print('CAST',len(set(o['piece'] for o in parts)),len(parts))


def build(out,stage,save=''):
  assemble()
  if stage=='back':
    for ob in bpy.context.scene.objects:
      if ob['bundle08'] in ('face','hair'):ob.hide_render=True
    return page(out/'back.png',[134.,180.,-152.],(.0,580.,14.),(412.,837.),px=355)
  if stage=='face':
    return page(out/'face.png',[.0,34.45,-47.,(108.,-14.)],(.0,98.,8.),(216.,212.),px=349)
  if save=='parts':store(out,stage)
  page(out/(stage+'.png'),[.0,34.45,90.,180.,-147.],(0.,494.,0.),(402.,1011.),px=333)


if __name__=='__main__':entrypoint(build)
