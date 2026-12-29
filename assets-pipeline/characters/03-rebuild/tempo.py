"""S117. The calf, shoe and tread of the balanced runner."""
from pathlib import Path
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from drafting import reset
from studio import print_page,save
from build import attach
import sock
import rubber
from mathutils import Matrix
from drafting import world


STEPS={'sock':sock.socks}
SIDE=((0,49,90,180),(0,934,14),259,156,381)
SETTINGS={'sock':((0,90,180,-43),(0,820,0),244,264,292)}


STEPS['outsole']=rubber.outsole_base
SETTINGS['outsole']=SIDE

STEPS['traction']=rubber.rubber
SETTINGS['traction']=SIDE

STEPS['relief']=rubber.shank
SETTINGS['relief']=SIDE

STEPS['foam']=rubber.foam
SETTINGS['foam']=SIDE

STEPS['bumper']=rubber.guards
SETTINGS['bumper']=SIDE

def inspect(stage,dest,options):
  reset()
  for key,fn in STEPS.items():
    fn()
    if key==stage:
      break
  else:
    raise KeyError(stage)
  dest.mkdir(exist_ok=True,parents=True)
  save(dest/(stage+'.blend'),'parts' in options)
  if 'legs' in options:
    attach('athlete')
  if 'bottom' in options:
    centre=world((0,978,20))
    for obj in tuple(bpy.context.scene.objects):
      if obj.get('zone')=='shoe':
        obj.matrix_world=(Matrix.Translation(centre)@Matrix.Rotation(-1.57079632679,4,'X')@
                          Matrix.Translation(-centre))
      else:
        for g in tuple(obj.users_collection):
          g.objects.unlink(obj)
    SETTINGS[stage]=((0,),(0,978,20),228,186,634)
  if 'left' in options:
    for group in tuple(bpy.context.scene.collection.children):
      if not group.name.endswith(' L'):
        bpy.context.scene.collection.children.unlink(group)
    SETTINGS[stage]=((0,90,180),(67,942,18),184,112,466)
  print_page(dest/(stage+'.png'),*SETTINGS[stage])


if __name__=='__main__':
  folder,stage,*opts=sys.argv[sys.argv.index('--')+1:]
  inspect(stage,Path(folder),opts)
