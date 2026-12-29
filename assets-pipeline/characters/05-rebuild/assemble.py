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
  dest=folder/(shot+'.png')
  if shot=='kai':
    audit()
    join()
    keep(folder,shot)
    plate(dest,(0,501,-9),435,1042,[142,0,90,-39,180],366)
    return
  from portrait import face
  blank()
  face('head','calm' if shot=='back' else shot)
  for source in ['athlete','kit']:
    retrieve(source,['AM','AN'])
  if shot=='back':
    retrieve('trail')
    plate(dest,(0,521,0),427,1031,[141,180,0],314)
  else:
    retrieve('curls')
    # Isolate the collar and the jaw without putting the opposite arm
    # through the adjacent portrait on the plate.
    for o in bpy.context.scene.objects:
      if o['part'].split()[0][2:] in ('W','X'):
        o.hide_render=True
    focus=((0,114,-19),268,247,352) if shot=='grin' else ((0,119,-46),312,262,359)
    target,width,height,pixels=focus
    plate(dest,target,width,height,[0,34.45,90,-48,147],pixels)


if __name__=='__main__':
  root,name=sys.argv[sys.argv.index('--')+1:]
  render(Path(root),name)
