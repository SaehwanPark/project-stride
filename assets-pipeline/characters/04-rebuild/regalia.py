"""04U–W. Print the new pieces over the adopted limbs and head."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))

from draft import start
from printroom import save,pull,plate
from reach import printbuild
import stripe
import leggings
import palm
import mantle
import bib


def sew(stage):
  omit=['04T02']
  stripe.jersey()
  if stage=='base':
    return omit
  stripe.chest()
  if stage=='panel':
    return omit
  stripe.gild()
  if stage=='pipe':
    return omit
  bib.setnumber(False)
  bib.setnumber(True)
  if stage=='bib':
    return omit
  stripe.sleeve("L",1)
  stripe.sleeve("R",-1)
  if stage=='sleeves':
    return omit
  mantle.outer()
  if stage=='collar':
    return omit
  mantle.rim()
  if stage=='trimmed':
    return omit
  palm.wrist("L",1)
  if stage=='cuff':
    return omit
  omit.extend(["04T04L","04T04R"])
  palm.glove("L",1)
  if stage=='grip':
    return omit
  palm.shield("L",1)
  palm.wrist("R",-1)
  palm.glove("R",-1)
  palm.shield("R",-1)
  if stage=='gloves':
    return omit
  omit.append("04T07")
  leggings.race()
  if stage=='white':
    return omit
  leggings.ankle("L",1)
  leggings.ankle("R",-1)
  if stage=='kit':
    return omit
  raise KeyError(stage)


def run(folder,stage,style,*options):
  start()
  omit=sew(stage)
  save(folder/(stage+'.blend'),'parts' in options)
  pull('figure',omit)
  target=folder/(stage+'.png')
  if style=='collar':
    pull('head')
    pull('tied')
    plate(target,(0,219,15),223,207,(0,46,90,136,180),348)
  elif style=='hand':
    import bpy
    for ob in bpy.context.scene.objects:
      part=ob.get('part','').split()[0]
      ob.hide_render=not (part.endswith('L') and part.startswith(('04V','04T0')) and part!='04T08L')
    plate(target,(127,503,0),133,139,(0,72,-114,180),341)
  elif style=='cuffs':
    plate(target,(0,915,-10),310,143,(0,77,180),425)
  else:
    printbuild(target,style)


if __name__=='__main__':
  out,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(out),*args)
