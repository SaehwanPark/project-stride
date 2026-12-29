"""Staged head proofs. Positive yaw turns toward the viewer's left."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from rack08 import prepare,store,page,entrypoint
import wedge,aperture,cut08

from aperture import Look as L
from cut08 import Mouth as M

POSES={
  'plain':(L(),M()),
  'smile':(L(happy=.212),M(10.93,129.6,2.63)),
  'cheer':(L(shut=1.,happy=1.),M(14.39,126.43,2.41,11.83,.742,.205,.74)),
  'set':(L(cut=.94),M(7.21,128.89,-.71)),
  'caught':(L(widen=.91),M(4.84,125.2,-1.18,6.21,.38,.0,.82)),
  'unsure':(L(doubt=.74,worn=.28),M(8.49,127.74,-.81,.83,.05,.0,.0,.69)),
  'left':(L(side=.811),M()),
  'right':(L(side=-.811),M()),
  'breathe':(L(widen=.224),M(5.65,125.72,-.17,6.29,.371,.046,.67)),
  'purse':(L(cut=.14),M(3.95,126.98,-.3,4.33,.169,.0,.77)),
  'snap':(L(cut=.93,lift=.822),M(7.36,126.82,-1.2,3.02,.154,.71)),
  'blink':(L(shut=1.),M()),
}


def make(stage,mood):
  look,words=POSES[mood]
  wedge.draw(words.drop)
  if stage=='jaw':return
  import ear08
  ear08.draw()
  if stage=='ear':return
  aperture.porcelain(look)
  if stage=='white':return
  aperture.iris(look)
  if stage=='iris':return
  import lash08
  lash08.top(look)
  if stage=='line':return
  lash08.lower(look)
  if stage=='lower':return
  lash08.brow(look)
  if stage=='brow':return
  import tip08
  tip08.draw()
  if stage=='nose':return
  cut08.outline(words)
  if stage=='lips':return
  cut08.inside(words)
  if stage=='face':return
  raise KeyError(stage)


def seams(label):
  import bpy
  from mathutils.bvhtree import BVHTree
  def tree(ob):
    return BVHTree.FromPolygons([v.co for v in ob.data.vertices],[p.vertices[:] for p in ob.data.polygons])
  objects=bpy.context.scene.objects
  skin=tree(objects['Amber'])
  for name in ('Stroke 0','Stroke 1','Open','Enamel'):
    overlap=skin.overlap(tree(objects[name]))
    if overlap:print('TOUCH',label,name,len(overlap))


def sheet(file):
  from grid08 import PX
  from rack08 import arrange,expose
  import bpy
  w,h=153.*PX,159.*PX
  base=bpy.context.scene.collection
  for i,(label,angle) in enumerate(zip(POSES,
      [0.,34.45,(20.,-14.),0.,-16.,14.,0.,-14.,32.,0.,(-31.,13.),17.],strict=True)):
    old=set(base.children)
    make('face',label)
    seams(label)
    frame=arrange(i,4,3,(0.,86.,5.),w,h,angle)
    for part in set(base.children)-old:
      part.name=label+' '+part.name
      for ob in list(part.objects):
        ob.name=label+' '+ob.name
        ob.matrix_world=frame
  expose(file,1224,954,4.*w,3.*h)


def build(out,stage,mood='plain',save=''):
  prepare()
  if stage=='sheet':return sheet(out/'sheet.png')
  if stage=='profile':
    make('face',mood)
    seams(mood)
    return page(out/'profile.png',[56.,79.,90.],(0.,119.,6.),(149.,108.),px=395)
  make(stage,mood)
  if save=='parts':store(out,stage,True)
  page(out/(stage+'.png'),[.0,34.45,-45.,90.],(.0,85.,3.),(155.,153.),px=330)


if __name__=='__main__':entrypoint(build)
