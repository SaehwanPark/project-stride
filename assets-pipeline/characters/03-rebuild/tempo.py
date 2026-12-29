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
import upper
import laces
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

STEPS['upper']=upper.shoes
SETTINGS['upper']=SIDE

STEPS['padding']=upper.padding
SETTINGS['padding']=SIDE

STEPS['trim']=upper.trim
SETTINGS['trim']=SIDE

STEPS['tongue']=laces.tabs
SETTINGS['tongue']=SIDE

STEPS['lace']=laces.lace
SETTINGS['lace']=SIDE

STEPS['knot']=laces.bow
SETTINGS['knot']=SIDE

STEPS['vamp']=laces.vamp
SETTINGS['vamp']=SIDE

STEPS['tempo']=lambda:None
SETTINGS['tempo']=((0,90,180,-45),(0,863,9),273,298,396)

def inspect(stage,dest,options):
  reset()
  for key,fn in STEPS.items():
    fn()
    if key==stage:
      break
  else:
    raise KeyError(stage)
  dest.mkdir(exist_ok=True,parents=True)
  pads=set()
  for ob in bpy.context.scene.objects:
    if ob.get('contact'):
      x,y,d=ob.data.vertices[ob['soleIndex']].co
      print('CONTACT',ob['contact'],[round(n,7) for n in (x,d,-y)])
      pads.add(ob['contact'])
  if stage=='tempo':
    assert pads=={site+face+side for site in ['Heel','Ball','Tip']
                  for face in ['Medial','Lateral'] for side in 'LR'}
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
