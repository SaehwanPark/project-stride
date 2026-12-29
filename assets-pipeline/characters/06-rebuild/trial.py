"""Bind S145 and inspect the action keys on the assembled geometry."""
from pathlib import Path
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from tracing import HOME
from table import record
import skeleton,skin
from startline import exact


def open_stance():
  exact(145)
  bpy.ops.wm.open_mainfile(filepath=str(HOME/'stance.blend'),load_ui=False)
  return skin.install()


def run(path,stage,*args):
  if stage=='bind':
    actor=open_stance()
    record(path,stage)
    return
  source='channel' if stage=='runner' else 'runner' if stage in ('grid','attack','field','rise') else 'bind'
  bpy.ops.wm.open_mainfile(filepath=str(path.parent/args[0]/(source+'.blend')),load_ui=False)
  actor=bpy.data.objects[skeleton.NAME]
  from pressure import Track
  from poses import line
  from pace import pitch
  track=Track(actor)
  if stage=='pitch':
    def key(f):
      return lambda:pitch(track,f).write()
    line(path/'pitch.png',actor,[(key(f),a) for f,a in [
        (0,90),(8,90),(16,90),(25,90),(34,90),(43,90),(48,90),(58,41),
        (13,0),(29,-41),(64,-128),(75,169)]],check=True)
    return
  if stage=='hip':
    def key(f):
      return lambda:pitch(track,f).write()
    line(path/'hip.png',actor,[(key(f),a) for f,a in [
        (13,45),(27,153),(29,8),(48,0)]],
        window=(.953,.982),focus=(0.,-.04,1.06),check=True,px=348)
    return
  if stage=='inspect':
    from poses import contact_issue
    from chase import race
    for f in [81,82]:
      print('FRAME',f)
      race(track,f,"BlockR").write()
      bpy.context.view_layer.update()
      contact_issue()
    return
  if stage=='channel':
    from eyes import capture
    capture()
    record(path,stage)
    return
  if stage=='go':
    from lineup import ready,start
    def key(func,f):
      return lambda:func(track,f).write()
    line(path/'go.png',actor,[(key(ready,f),a) for f,a in [(0,0),(19,-45),(51,69),(100,90)]]
         +[(key(start,f),a) for f,a in [(13,0),(23,90),(29,90),(36,90),
                                       (44,90),(50,-34),(66,-70),(76,-151)]],check=True)
    return
  if stage=='tuck':
    from lineup import ready,start
    def key(func,f):
      return lambda:func(track,f).write()
    line(path/'tuck.png',actor,[(key(ready,f),a) for f,a in [(19,3),(51,-37),(100,-61)]]
         +[(key(start,f),a) for f,a in [(5,26),(29,81),(66,-69)]],3,
         window=(1.54,1.91),check=True)
    return
  if stage=='material':
    from lineup import start
    from math import radians
    from mathutils import Vector,Matrix
    start(track,66).write()
    bpy.context.view_layer.update()
    scene=bpy.context.scene
    graph=bpy.context.evaluated_depsgraph_get()
    inverse=Matrix.Rotation(radians(-69.),4,'Z')
    for y in range(533,544,2):
      row=[]
      for x in range(726,736,2):
        p=Vector((0.,-.08,.917))+inverse@Vector(((x-710)*1.54/284.,-2.,(528.75-y)*1.54/284.))
        step=inverse@Vector((0.,1.,0.))
        for _ in range(12):
          found,q,n,idx,o,_=scene.ray_cast(graph,p,step)
          if not found:break
          if n.dot(step)<0.:
            row.append(o.name+' '+str(idx))
            break
          p=q+step*.00001
      print('PIXEL',y,row)
    return
  if stage=='gear':
    from changes import run
    from chase import race
    def pick(fn,mode,f,a):
      return (lambda:fn(track,f,mode).write(),a)
    line(path/'gear.png',actor,[
      pick(run,'Tap',14,90),pick(run,'SettleIn',32,90),
      pick(run,'CheckStep',43,90),pick(run,'CheckStep',70,-53),
      pick(race,'BlockL',29,21),pick(race,'BlockR',69,-37),
      pick(race,'BlockL',82,-49),pick(race,'BlockR',47,137),
      pick(race,'Dash',5,90),pick(race,'Dash',30,-90),
      pick(race,'Spent',19,90),pick(race,'Spent',58,-25)],check=True)
    return
  if stage=='guard':
    from chase import race
    def key(mode,f):
      return lambda:race(track,f,mode).write()
    line(path/'guard.png',actor,[(key(mode,f),a) for mode,f,a in [
      ('BlockL',29,21),('BlockL',72,-50),('BlockL',82,-36),('BlockL',93,0),
      ('BlockR',22,21),('BlockR',32,-2),('BlockR',43,91),('BlockR',81,145)]],
      window=(1.48,1.86),check=True)
    return
  if stage=='recover':
    from floatstep import hang,spent
    from chase import race
    def key(func,f,*arg):
      return lambda:func(track,f,*arg).write()
    line(path/'recover.png',actor,
       [(key(race,81,'BlockR'),145),(key(race,82,'BlockR'),-26),
        (key(hang,22),90),(key(hang,68),-7),
        (key(spent,12,1),0),(key(spent,27,1),42),
        (key(spent,64,-1),-36),(key(spent,89,-1),103)],check=True)
    return
  if stage=='runner':
    import takes
    takes.write(track)
    record(path,stage)
    return
  if stage in ('grid','attack','field'):
    from takes import select
    import eyes
    eyes.turn(True)
    def sample(name,f,yaw,**face):
      def put():
        select(actor,name,f)
        eyes.show(**face)
      return put,yaw
    if stage=='grid':
      picks=[sample('Ready',0,0,smile=.67),sample('Ready',19,-32,heels=.84,grin=.4),
             sample('Ready',51,49,intent=.44),sample('Ready',100,90,intent=.86)]
      picks+=[sample('Pounce',f,a,rush=.81) for f,a in
              [(8,52),(17,90),(29,90),(36,90),(47,90),(50,-90),(66,-64),(76,-137)]]
    elif stage=='attack':
      picks=[sample('Pitch',f,90,rush=.6) for f in (0,6,12,16,24,34,42,48)]
      picks+=[sample('Dash',f,a,tight=.68) for f,a in [(5,-63),(31,0),(68,127),(81,-90)]]
    else:
      picks=[sample('Tap',19,90,smile=.31),sample('SettleIn',32,-81,rush=.58),
             sample('BlockL',29,21,left=.74,stern=.68),sample('BlockL',82,-36,left=.72,stern=.57),
             sample('BlockR',32,13,right=.78,stern=.71),sample('BlockR',81,145,right=.78,stern=.7),
             sample('Air',22,90,shock=.37),sample('Air',68,-7,tight=.45),
             sample('Spent',19,46,pant=.71),sample('CheckStep',43,-90,puff=.7),
             sample('RestL',12,0,pant=.83),sample('RestR',64,-61,smile=.61)]
    line(path/(stage+'.png'),actor,picks,check=True)
    return
  if stage=='fold':
    from poses import overlap
    from chase import race
    for name,t in [('Pitch',12),('Pitch',24),('BlockR',81)]:
      pose=pitch(track,t) if name=='Pitch' else race(track,t,name)
      pose.write()
      bpy.context.view_layer.update()
      overlap(name,t)
    return
  if stage=='rise':
    from poses import overlap
    from takes import select
    for name,t in [('Pitch',12),('Pitch',24),('BlockR',81)]:
      select(actor,name,t)
      bpy.context.view_layer.update()
      overlap(name,t)
    return
  raise KeyError(stage)


if __name__=='__main__':
  out,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(out),*args)
