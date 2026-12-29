"""S118. Assemble only the reviewed local files. Work in Mina's coordinates."""
from pathlib import Path
import sys
import bpy
from hashlib import sha256
sys.path.insert(0,str(Path(__file__).resolve().parent))
from drafting import BASE,reset
from studio import print_page,save
from build import attach
import portrait
from light import reflected

SOURCES=('ready','tied','athlete','uniform','tempo')


def check():
  for n in range(113,118):
    for line in (BASE/f's{n}.sha256').read_text().splitlines():
      key,rel=line.split()
      assert sha256((BASE/rel).read_bytes()).hexdigest()==key,rel
  print('S113-117 manifest match')


def join(mood='rest'):
  reset()
  for source in SOURCES:
    if source=='ready' and mood!='rest':
      portrait.build('ready',mood)
    else:
      attach(source)
  scene=bpy.context.scene
  scene.collection.children.unlink(bpy.data.collections['03Z02 Jersey block'])
  parts=sorted(g.name.split()[0] for g in scene.collection.children)
  assert len(set(parts))==len(parts)==75
  print('MEMBERS',parts)
  objects=scene.objects
  for obj in objects:
    assert obj.type=='MESH' and obj.get('part') and not obj.modifiers,obj.name
    for tag in ('ink','mark','chain'):
      other=obj.get(tag)
      if other:
        assert other in objects,other
  assert len([o for o in objects if o.get('contact')])==12


def review(folder,stage,options):
  folder.mkdir(exist_ok=True,parents=True)
  check()
  join(next((t for t in options if t in portrait.ACTING),'rest'))
  if stage!='draft':
    reflected()
  save(folder/(stage+'.blend'),False)
  if stage=='shape':
    for ob in tuple(bpy.context.scene.objects):
      if ob['part'].split()[0] in ['03'+chr(i) for i in range(65,90)]+['03W04']:
        for g in tuple(ob.users_collection):
          g.objects.unlink(ob)
    spec=((180,139,-139),(0,565,0),384,884,278)
  elif 'head' in options:
    spec=((0,39,90,164,-69),(0,94,-6),191,191,324)
  else:
    spec=((0,42,90,143,180),(0,496,0),397,1017,350)
  print_page(folder/(stage+'.png'),*spec,clay=stage=='shape')


if __name__=='__main__':
  dest,stage,*opts=sys.argv[sys.argv.index('--')+1:]
  review(Path(dest),stage,opts)
