"""Review each layer of the trail shoe and inspect the marked rubber surfaces."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from marks import blank
from bench import keep,plate,retrieve
import trail


def add(stop):
  trail.slab('R',-1,'BK')
  if stop=='base':
    return
  trail.channel('R',-1,'BL')
  if stop=='split':
    return
  trail.lugs('R',-1,'BM')
  if stop=='claws':
    return
  trail.siping('R',-1,'BN')
  if stop=='siping':
    return
  import upper
  upper.mesh_upper('R',-1,'BO')
  if stop=='mesh':
    return
  upper.lip('R',-1,'BP')
  if stop=='lip':
    return
  upper.counter('R',-1,'BQ')
  if stop=='heel':
    return
  upper.toe('R',-1,'BR')
  if stop=='cap':
    return
  upper.quarter('R',-1,'BS')
  if stop=='quarter':
    return
  import cording
  cording.tongue('R',-1,'BT')
  if stop=='tongue':
    return
  cording.lace('R',-1,'BU')
  if stop=='lace':
    return
  cording.bow('R',-1,'BV')
  if stop=='bow':
    return
  duties=[trail.slab,trail.channel,trail.lugs,trail.siping,
          upper.mesh_upper,upper.lip,upper.counter,upper.toe,upper.quarter,
          cording.tongue,cording.lace,cording.bow]
  codes=['BW','BX','BY','BZ','CA','CB','CC','CD','CE','CF','CG','CH']
  for operation,code in zip(duties,codes,strict=True):
    operation('L',1,code)
  verify()
  if stop=='trail':
    return
  raise KeyError(stop)


def verify():
  import bpy
  from mathutils import Vector
  from marks import UNIT,drawing
  contacts={}
  for o in bpy.context.scene.objects:
    if o.get('rubber'):
      assert min(v.co.z for v in o.data.vertices)>=-1e-7
    if o.get('contact'):
      assert o.get('rubber')
      vertex=o.data.vertices[o['soleIndex']].co
      mark=o['contact']
      assert mark not in contacts
      assert abs(min(v.co.z for v in o.data.vertices)-vertex.z)<1e-7
      contacts[mark]=vertex
      print('PAD',mark,*(round(v,3) for v in drawing(vertex)))
  for ref in ('Heel','Ball','Tip'):
    for edge in ('Medial','Lateral'):
      a,b=[contacts[ref+edge+k] for k in 'LR']
      assert (a-Vector((-b.x,b.y,b.z))).length<1e-6
      assert abs(a.z/UNIT-(2.73 if ref=='Tip' else 0))<.001
  assert len(contacts)==12


def run(folder,name,*args):
  blank()
  add(name)
  keep(folder,name,'parts' in args)
  if 'pair' in args:
    retrieve('athlete',['V','W','X','Y','Z','AA','AB','AC','AD','AE','AF','AG','AH','AI','AJ','AK','AL','AM','AN'])
    retrieve('kit',['A'+ch for ch in 'QRSTUVWXYZ']+['B'+ch for ch in 'ABCDEFGH'])
    plate(folder/(name+'.png'),(0,948,10),358,181,[144,0,90,180],439)
  else:
    underside='under' in args
    angle=(0,-90) if underside else (-31,39)
    plate(folder/(name+'.png'),(-112,957,14),189,183,[132,0,90,angle],293)


if __name__=='__main__':
  root,style,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(root),style,*args)
