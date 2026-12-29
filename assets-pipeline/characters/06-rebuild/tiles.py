"""Independent shape drawings, on a common camera and scale."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from math import radians
import bpy
from mathutils import Matrix
from tracing import UNIT,loc,start
from table import expose
from feature import draw,EXPRESSIONS


def poses(folder,key):
  start()
  cast=list(EXPRESSIONS)
  angles=[0]*12
  if key=='move':
    cast=['smile','grin','joy','wink','rush','pant','shock','tight']
    angles=[90,43,(-38,13),-36,33,(47,14),73,-59]
  w,h=129*UNIT,145*UNIT
  rows=len(cast)//4
  for i,(name,view) in enumerate(zip(cast,angles)):
    draw('face',name)
    print(i,name,view)
    yaw,pitch=view if isinstance(view,tuple) else (view,0)
    rot=Matrix.Rotation(radians(pitch),4,'X')@Matrix.Rotation(-radians(yaw),4,'Z')
    place=Matrix.Translation(((i%4-1.5)*w,0,(rows*.5-i//4-.5)*h))
    for c in bpy.context.scene.collection.children:
      if not c.name.startswith('06'):
        continue
      for o in c.objects:
        o.matrix_world=place@rot@Matrix.Translation(-loc((0,77,0)))
        o.name=name+' '+o.name
      c.name=name+' '+c.name
  expose(folder/(key+'.png'),1240,round(rows*310*h/w),w*4,h*rows)


if __name__=='__main__':
  folder,key=sys.argv[sys.argv.index('--')+1:]
  poses(Path(folder),key)
