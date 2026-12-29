"""05. Review one garment component at a time on the body."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from marks import blank
from bench import keep,plate,retrieve
import cut


def add(stop):
  cut.base()
  if stop=='tank':
    return
  cut.neck_edge()
  if stop=='neck':
    return
  cut.armhole()
  if stop=='binding':
    return
  import straps
  straps.shoulder()
  if stop=='shoulder':
    return
  straps.flank(0,'AU')
  if stop=='flank':
    return
  straps.flank(1,'AV')
  if stop=='blue':
    return
  straps.flank(2,'AW')
  if stop=='pearl':
    return
  straps.cross(1,'AX')
  if stop=='under':
    return
  straps.cross(-1,'AY')
  if stop=='over':
    return
  import digits
  digits.number(True,'AZ')
  if stop=='chest':
    return
  digits.number(False,'BA')
  if stop=='back':
    return
  straps.tails()
  if stop=='hem':
    return
  import bike
  bike.waist()
  if stop=='belt':
    return
  bike.sleeve(-1,'R','BD')
  if stop=='rshort':
    return
  bike.sleeve(1,'L','BE')
  if stop=='lshort':
    return
  bike.seams()
  if stop=='seam':
    return
  import wraps
  wraps.wrap('R',-1,'BG')
  if stop=='rwrap':
    return
  wraps.wrap('L',1,'BH')
  if stop=='lwrap':
    return
  wraps.sock('R',-1,'BI')
  if stop=='rsock':
    return
  wraps.sock('L',1,'BJ')
  if stop in ('lsock','kit'):
    return
  raise KeyError(stop)


def run(folder,name,*args):
  blank()
  add(name)
  keep(folder,name,'parts' in args)
  retrieve('athlete',['AM'] if 'block' in args else ['AM','AN'])
  if 'full' in args:
    retrieve('head')
    retrieve('curls')
    plate(folder/(name+'.png'),(0,476,0),439,996,[143,0,90,180,-38],346)
  elif 'short' in args:
    import bpy
    for o in bpy.context.scene.objects:
      if o['part'].split()[0][2:] in ('W','X','Y','Z','AA','AB','AC','AD','AE','AF','AG','AH','AI','AJ','AK','AL','BG','BH'):
        o.hide_render=True
      if name in ('belt','rshort') and o['part'].split()[0][2:] in ('AO','AP','AN'):
        o.hide_render=True
    plate(folder/(name+'.png'),(0,518,2),288,291,[138,0,90,180],297)
  elif 'wrist' in args:
    import bpy
    right=name=='rwrap'
    for ob in bpy.context.scene.objects:
      ob.hide_render=not ob['part'].endswith(' R' if right else ' L') or 'Bike short' in ob['part']
    plate(folder/(name+'.png'),(-163 if right else 163,452,5),121,118,[141,0,90,180],239)
  elif 'ankle' in args:
    import bpy
    right=name=='rsock'
    for ob in bpy.context.scene.objects:
      ob.hide_render=not ob['part'].endswith(' R' if right else ' L') or 'Bike short' in ob['part']
    plate(folder/(name+'.png'),(-104 if right else 104,916,-28),98,104,[142,0,-91,180],211)
  else:
    plate(folder/(name+'.png'),(0,322,8),277,292,[147,0,90,180],336)


if __name__=='__main__':
  root,style,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(root),style,*args)
