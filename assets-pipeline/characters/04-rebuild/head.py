"""04 / S122. A head study from front, left three-quarter, side and reverse."""
from pathlib import Path
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from draft import start
from printroom import plate,save
import planes
import voice
import ear
import eyes


E=eyes.Look
M=voice.Mouth
TAKES={
  'still':(E(),M()),
  'smile':(E(smile=.29),M(9.47,.041,1.95,-.16)),
  'joy':(E(smile=1,close=1),M(11.37,6.76,3.12,-.124,.92,.186)),
  'serious':(E(focus=1),M(7.42,.064,-1.05,.073)),
  'surprise':(E(surprise=1),M(5.18,5.75,-.361,-.01,.71,.075,.653)),
  'uneasy':(E(worry=1,across=-.32),M(8,1.58,-1.14,.91,.24,.56)),
  'wink':(E(wink=1),M(9.1,.08,1.91,.57)),
  'effort':(E(focus=.72,below=-.237),M(7.14,1.41,-.63,.23,.22,.75)),
  'winded':(E(worry=.29,close=.26,below=.42),M(6.74,4.17,-.177,.13,.54,.185,.762)),
  'laugh':(E(smile=.88,close=.84),M(10.73,4.13,1.73,.42,.56,.329)),
  'blink':(E(close=1),M()),
}


def sculpt(stage,expression='still'):
  eye,lip=TAKES[expression]
  planes.build(lip.jaw)
  if stage=='jaw':
    return
  ear.draw()
  if stage=='ears':
    return
  eyes.white(eye)
  if stage=='ivory':
    return
  eyes.iris(eye)
  if stage=='amethyst':
    return
  eyes.writing(eye)
  if stage=='stroke':
    return
  eyes.lower(eye)
  if stage=='wing':
    return
  eyes.brows(eye)
  if stage=='brows':
    return
  voice.nose()
  if stage=='nose':
    return
  voice.pen(lip)
  if stage=='pen':
    return
  voice.inside(lip)
  if stage=='head':
    return
  raise KeyError(stage)


def faces(path):
  import bpy
  from printroom import expose,mount
  from draft import U
  cases=list(TAKES)+['joy']
  for i,token in enumerate(cases):
    old=set(bpy.context.scene.objects)
    sculpt('head',token)
    fresh=set(bpy.context.scene.objects)-old
    off=((i%4-1.5)*U*112,0,(1-i//4)*U*113)
    angle=(0,0,0,0,0,0,-36,42,-49,27,44,34.45)[i]
    mount(fresh,off,angle,(0,122,14),-13 if i==11 else 0)
    for ob in fresh:
      ob.hide_render=True
  expose(path/'faces.png',1300,984,448*U)


def run(path,stage,opts):
  start()
  if stage=='faces':
    return faces(path)
  sculpt(stage,opts[0] if opts else 'still')
  save(path/(stage+'.blend'),'parts' in opts)
  plate(path/(stage+'.png'),(0,121,12),121,125,(0,42,90,-42),359)


if __name__=='__main__':
  target,name,*settings=sys.argv[sys.argv.index('--')+1:]
  run(Path(target),name,settings)
