"""Reopen only Sora's five accepted sources. Keep her neutral pose as the bind shape."""
from hashlib import sha256
from pathlib import Path
import sys
import bpy
sys.path.insert(0,str(Path(__file__).resolve().parent))
from tracing import HOME,start,cast,loc,ramp
from table import wear,record,layout
from feature import draw


def exact(stage):
  index=HOME/f's{stage}.sha256'
  for line in index.read_text().splitlines():
    digest,name=line.split(maxsplit=1)
    assert sha256((HOME/name).read_bytes()).hexdigest()==digest,name


def shoulder_join(scene):
  # Keep the line along the sleeve contour but taper its upper return where the
  # separate cap meets the torso. Raise the printed bands over that seam.
  for ob in scene.objects:
    if ob.get('outline','').startswith('Jade '):
      lining=ob.data
      sleeve=scene.objects[ob['outline']].data
      for v,p in zip(lining.vertices,sleeve.vertices):
        blend=ramp(169.,181.,cast(p.co).y)
        v.co=p.co.lerp(v.co,.083+.917*blend)
      lining.update()
    if ob['section'].split()[0] in ('06AM','06AN'):
      side=1 if ob['arm']=='L' else -1
      for v in ob.data.vertices:
        x,y,z=cast(v.co)
        arc=ramp(160.,168.4,y)*ramp(184.,173.,y)
        v.co=loc((x+side*.37*arc,y-.69*arc,z))
      ob.data.update()


def assemble(mode):
  start()
  for stage in range(140,145):
    exact(stage)
  if mode=='still':
    wear('face')
  else:
    draw('face',mode)
  wear('braids')
  wear('form',('W','X','Z'))
  wear('track')
  wear('hydro')
  scene=bpy.context.scene
  shoulder_join(scene)
  labels={c.name.split()[0][2:] for c in scene.collection.children}
  assert len(labels)==57 and not labels.intersection(('W','X','Z')),labels
  marks={}
  for ob in scene.objects:
    assert ob.type=='MESH' and not ob.get('pattern'),ob.name
    if ob.get('outline'):
      pair=scene.objects[ob['outline']]
      assert pair['section']==ob['section'] and len(pair.data.vertices)==len(ob.data.vertices),ob.name
    if ob.get('contact'):
      assert ob['rubber'] and ob['contact'].endswith(ob['shoe'])
      marks[ob['contact']]=tuple(cast(ob.data.vertices[ob['soleIndex']].co))
  assert len(marks)==12
  print('ASSEMBLY',len(labels),'parts',len(scene.objects),'pieces',len(marks),'marks',mode)


def run(out,name,mode='still'):
  assemble(mode)
  record(out,name)
  views=[0,-37,90,180,-136]
  place=(0,438,7)
  crop=(412,905)
  if name=='field':
    # Look past the hair. Preserve the same costume, stance and proportions.
    for obj in bpy.context.scene.objects:
      obj.hide_render=obj['section'].split()[0][2:] in tuple('LMNOPQRSTU')
    views=[0,64,-128,180]
    place=(0,290,0)
    crop=(395,363)
  elif name=='head':
    place=(0,112,0)
    crop=(267,211)
    views=[0,34.45,-90,153]
  layout(out/(name+'.png'),place,crop,views,386)


if __name__=='__main__':
  out,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(out),*args)
