"""Build the accepted parts in order and stop at any independent study."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from marks import blank
from bench import keep,plate
import cheek
import smile
import focus
import concha


M=smile.Mouth
G=focus.Gaze
TAKES={
  'calm': (G(),M()),
  'nod': (G(cheer=.31),M(14.02,1.76)),
  'grin': (G(cheer=.21),smile.GRIN),
  'laugh': (G(shut=1,cheer=1),M(17.61,2.14,15.8,.804,.01,.212,.099,.791)),
  'set': (G(narrow=.92),M(10.37,-2.26,.11)),
  'gasp': (G(startle=1),M(5.64,-3.4,7.97,.54,.1,.014,.012,.873)),
  'wary': (G(narrow=.31,worried=1),M(13.51,-.76,4.07,.209,-1.31,.49,.476,.63)),
  'wink': (G(wink=1),M(16.63,2.3,8.67,.16,-.95,.461,.521,.71)),
  'blow': (G(narrow=.98),M(7.13,-1.37,3.67,.21,.011,.51,.367)),
  'shut': (G(shut=1),M()),
  'breath': (G(narrow=.32),M(8.27,-.678,4.91,.36,.271,.276,.097)),
  'drive': (G(narrow=.804,up=.41),M(12.97,-.63,4.49,.193,-.47,.455,.528,.691)),
}
def face(stop,name='calm'):
  eyes,lip=TAKES[name]
  cheek.draw(lip.jaw)
  if stop=='contour':
    return
  concha.ears()
  if stop=='ears':
    return
  focus.eyes(eyes)
  if stop=='ivory':
    return
  focus.honey(eyes)
  if stop=='gold':
    return
  focus.upper(eyes)
  if stop=='wing':
    return
  focus.lower(eyes)
  if stop=='edge':
    return
  focus.brows(eyes)
  if stop=='arch':
    return
  smile.nose()
  if stop=='bridge':
    return
  smile.outline(lip)
  if stop=='pen':
    return
  smile.enamel(lip)
  if stop in ('teeth','head'):
    return
  raise KeyError(stop)


def impressions(folder):
  import bpy
  from marks import world,UNIT
  from mathutils import Vector
  from bench import print_image
  for i,name in enumerate(TAKES):
    face('head',name)
    for c in bpy.context.scene.collection.children:
      if not c.name.startswith('05'):
        continue
      c.name=name+' '+c.name
      for o in c.objects:
        o.name=name+' '+o.name
        o.location=Vector(((i%4-1.5)*91,0,(1-i//4)*122))*UNIT-world((0,124,0))
  print_image(folder/'faces.png',366*UNIT,(1104,1110))


def run(folder,name,*args):
  blank()
  if name=='faces':
    impressions(folder)
    return
  face(name,args[0] if args else 'calm')
  keep(folder,name,'parts' in args)
  plate(folder/(name+'.png'),(0,122,10),129,125,[0,42,90,-46],348)


if __name__=='__main__':
  root,style,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(root),style,*args)
