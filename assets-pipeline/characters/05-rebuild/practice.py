"""Render independent stages of the rig on the approved static figure."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bench import keep
import bind_kai


def build(folder,stage,*args):
  if stage=='rest':
    bind_kai.rest()
    keep(folder,'rest')
    return
  if stage=='skin':
    bind_kai.skin()
    keep(folder,'skin')
    return
  if stage=='express':
    import bpy,expression
    bpy.ops.wm.open_mainfile(filepath=str((folder.parent/args[0]/'skin.blend').resolve()),load_ui=False)
    expression.transfer()
    keep(folder,'express')
    return
  import bpy
  from frames import contact_sheet
  from effort import stride
  if stage in ('draw','attack','line','cross'):
    bpy.ops.wm.open_mainfile(filepath=str((folder.parent/args[0]/'runner.blend').resolve()),load_ui=False)
    rig=bpy.data.objects[bind_kai.NAME]
    if stage=='cross':
      from touch import hands
      hands(rig,[('pass',('Overtake',10)),('guard',('HoldL',19)),('set',('Onset',34))])
    elif stage=='draw':
      samples=[(('Ready',t),angle,face) for t,angle,face in
               [(0,-32,'grin'),(32,90,'press'),(51,90,'breath'),(72,-31,'out'),(95,90,'set')]]
      samples.extend([(('Onset',t),angle,'drive') for t,angle in
                      [(15,-40),(34,90),(47,90),(60,90),(79,126)]])
      contact_sheet(folder/'draw.png',rig,samples,cols=5,extent=1.69,height=2.06,pixels=304)
    elif stage=='attack':
      samples=[(('Hunt',t),90,'drive') for t in (0,6,12,16,22,31,41,48)]
      samples.extend([(('Overtake',t),a,'drive') for t,a in [(0,-12),(10,-39),(32,145),(69,179)]])
      contact_sheet(folder/'attack.png',rig,samples,extent=1.83,pixels=338)
    else:
      poses=[('Jog',14,-40,'nod'),('Cruise',7,90,'breath'),
             ('HoldL',19,23,'left'),('HoldR',65,-31,'right'),
             ('Float',47,141,'set'),('Spend',29,85,'blow'),
             ('Settle',63,88,'out'),('Settle',76,172,'breath')]
      contact_sheet(folder/'line.png',rig,[((n,t),a,m) for n,t,a,m in poses])
    return
  bpy.ops.wm.open_mainfile(filepath=str((folder.parent/args[0]/'express.blend').resolve()),load_ui=False)
  rig=bpy.data.objects[bind_kai.NAME]
  from pressure import scan
  scan(rig)
  if stage=='pocket':
    from release import mark,fire
    from touch import hands
    poses=[('Ready'+str(t),mark(rig,t)) for t in (66,72,81,100)]
    poses.extend([('Onset'+str(t),fire(rig,t)) for t in (7,16,25)])
    hands(rig,poses)
    return
  if stage=='take':
    from kicks import enact
    enact(rig)
    keep(folder,'runner')
    return
  if stage=='spaces':
    from touch import hands
    from kicks import GEARS,fire,mark
    poses=[('Ready'+str(t),mark(rig,t)) for t in (0,32,72,100)]
    poses.extend([('Onset'+str(t),fire(rig,t)) for t in (33,58)])
    poses.extend([(name+str(t),stride(rig,t,GEARS[name][1]))
                  for name,t in [('Jog',0),('Spend',12),('Settle',20),('Overtake',47),
                                 ('HoldL',0),('HoldR',64),('HoldL',82)]])
    hands(rig,poses)
    return
  if stage=='hunt':
    samples=[(stride(rig,u),90,65) for u in (0,8,16,27,35,49,69,89)]
    contact_sheet(folder/'hunt.png',rig,samples)
    return
  if stage=='angles':
    samples=[(stride(rig,u),a,65) for u,a in [(16,-36),(31,0),(58,125),(82,176)]]
    contact_sheet(folder/'angles.png',rig,samples,cols=4,extent=1.34,height=1.28,pixels=423,centre=(0,.032,1.204))
    return
  if stage=='bend':
    from frames import backdrop
    backdrop()
    samples=[(stride(rig,u),a,65) for u,a in [(8,125),(49,90),(16,90),(81,0)]]
    contact_sheet(folder/'bend.png',rig,samples,cols=4,extent=.86,height=.83,pixels=408,centre=(0,.09,1.027))
    return
  if stage=='touch':
    from touch import hands
    hands(rig,[(u,stride(rig,u)) for u in (0,5,8,12,20,31,37,47)])
    return
  if stage=='start':
    from release import mark,fire
    samples=[(mark(rig,u),a,mode) for u,a,mode in [(0,-46,17),(32,90,29),(51,90,59),(72,90,89),(100,90,29)]]
    samples.extend([(fire(rig,u),90,65) for u in (18,33,48,59,81)])
    contact_sheet(folder/'start.png',rig,samples,cols=5,extent=1.67,height=2.06,pixels=308,centre=(0,.02,.962))
    return
  raise KeyError(stage)


if __name__=='__main__':
  path,stage,*args=sys.argv[sys.argv.index('--')+1:]
  build(Path(path),stage,*args)
