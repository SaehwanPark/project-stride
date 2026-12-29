"""Assemble only Kai's independent sources. Keep the archived expression neutral."""
from hashlib import sha256
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
import bpy
from bench import keep,plate,retrieve
from marks import HERE,blank,UNIT
from shoe import verify


def audit():
  for step in range(131,136):
    index=HERE/f's{step}.sha256'
    for line in index.read_text().splitlines():
      digest,path=line.split(maxsplit=1)
      assert sha256((HERE/path).read_bytes()).hexdigest()==digest,path
    print('INPUT',step,len(index.read_text().splitlines()))


def join():
  blank()
  for source in ['head','curls','athlete','kit','trail']:
    retrieve(source,['AM','AN'])
  codes={c.name.split()[0] for c in bpy.context.scene.collection.children}
  assert len(codes)==84 and not {'05AM','05AN'}&codes
  objects=list(bpy.context.scene.objects)
  for o in objects:
    assert o.type=='MESH' and not o.get('fit')
    assert len(o.users_collection)==1 and o['part']==o.users_collection[0].name
    if o.get('ink'):
      core=bpy.data.objects[o['ink']]
      assert core['part']==o['part'] and len(core.data.vertices)==len(o.data.vertices)
    colours=o.data.color_attributes
    assert ('Satin' in colours)==('SatinDark' in colours)
  verify()
  bounds=[v.co.z for o in objects for v in o.data.vertices]
  print('JOIN',len(codes),len(objects),min(bounds),max(bounds))
  for field in ['Satin','SatinDark','FaceLight']:
    print('FIELD',field,sum(field in ob.data.color_attributes for ob in objects))


def render(folder,shot):
  audit()
  join()
  keep(folder,shot)
  plate(folder/(shot+'.png'),(0,501,-9),435,1042,[142,0,90,-39,180],366)


if __name__=='__main__':
  root,name=sys.argv[sys.argv.index('--')+1:]
  render(Path(root),name)
