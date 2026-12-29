"""Aero Carbon for Ren. Only the footwear is saved to the contact library."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
import bpy
from draft import start,PAIR
from printroom import save,pull,plate
import sole
import ties
import flare
import upper


def cut(stage):
  sole.sole('L',1)
  if stage=='rubber':
    return
  sole.bridge("L",1)
  if stage=='arch':
    return
  sole.foam("L",1)
  if stage=='foam':
    return
  upper.draw("L",1)
  if stage=='upper':
    return
  flare.shield("L",1)
  if stage=='shield':
    return
  flare.wave("L",1)
  if stage=='rose':
    return
  flare.guard("L",1)
  if stage=='guard':
    return
  ties.tongue("L",1)
  if stage=='tongue':
    return
  ties.eyelets("L",1)
  if stage=='rail':
    return
  ties.interlace("L",1)
  if stage=='lace':
    return
  ties.knot("L",1)
  if stage=='bow':
    return
  for piece in (sole.sole,sole.bridge,sole.foam,upper.draw,flare.shield,
                flare.wave,flare.guard,ties.tongue,ties.eyelets,ties.interlace,ties.knot):
    piece("R",-1)
  if stage=='aero':
    return
  raise KeyError(stage)


def reference(img,style):
  if style=='tread':
    from draft import U
    for ob in bpy.context.scene.objects:
      ob.location.x+=(-1 if ob.get('part','').split()[0].endswith('L') else 1)*69*U
    bpy.context.view_layer.update()
    plate(img,(0,989,17),178,170,(0,),613,tilt=-90)
    return
  if style=='base':
    plate(img,(110,983,16),111,161,(0,),438,tilt=-90)
    return
  if style=='pair':
    pull('kit')
    pull('figure',['04T02','04T04L','04T04R','04T07'])
    plate(img,(0,942,8),331,152,(0,47,93,180),411)
    return
  if style=='sock':
    pull('kit')
    pull('figure',['04T02','04T04L','04T04R','04T07'])
  for ob in bpy.context.scene.objects:
    ob.hide_render=not ob.get('part','').split()[0].endswith('L')
  if style=='heel':
    plate(img,(109,950,-12),107,118,(0,38,145,180),286)
  else:
    plate(img,(109,946,13),174,146,(0,47,90,-90,180),331)


def run(folder,stage,style,*opts):
  start()
  cut(stage)
  for ob in bpy.context.scene.objects:
    if 'contact' in ob:
      v=ob.data.vertices[ob['soleIndex']].co
      print('PAD',ob['contact'],*[round(a,7) for a in (v.x,v.z,-v.y)])
  save(folder/(stage+'.blend'),'parts' in opts)
  reference(folder/(stage+'.png'),style)


if __name__=='__main__':
  root,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(root),*args)
