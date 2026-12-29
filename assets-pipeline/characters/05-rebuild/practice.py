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
  bpy.ops.wm.open_mainfile(filepath=str((folder.parent/args[0]/'express.blend').resolve()),load_ui=False)
  rig=bpy.data.objects[bind_kai.NAME]
  from pressure import scan
  scan(rig)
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
