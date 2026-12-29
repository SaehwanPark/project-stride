"""Build the head in successive, independently reviewable sections."""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from table import record,layout
from tracing import start
import melon,sprig,laugh


L=sprig.Look
M=laugh.Line
EXPRESSIONS={
  'still':(L(),M()),
  'smile':(L(delight=.24),M(14.02,117.41,2.93)),
  'grin':(L(),laugh.SMILE),
  'joy':(L(shut=1,delight=1),M(16.09,111.38,1.11,13.81,.317,0,.568,3.9,0,.81)),
  'stern':(L(narrow=.751),M(10.39,115.92,-.876)),
  'shock':(L(lift=1),M(6.18,112.02,-3.8,11.5,.097,0,.47,3.,0,.53)),
  'worry':(L(worry=.94),M(11.49,115.43,-1.12,3.05,.629,.287,0,.82,.72,.58)),
  'wink':(L(wink=1,delight=.47),M(14.69,114.03,2.17,7.63,.477,.44,0,1.21,-1.1,.72)),
  'puff':(L(narrow=.41),M(5.57,113.17,-1.8,6.97,.238,0,.35,1.57,-.2,.72)),
  'rush':(L(narrow=.96,vertical=.32),M(10.96,114.87,-2.96,3.72,.51,.342,0,.92,-.27,.419)),
  'tight':(L(shut=1,narrow=.61),M(9.79,116.18,-.52,.63)),
  'pant':(L(worry=.48,narrow=.51),M(8.96,112.86,-1.34,9.11,.211,.114,.47,2.82,1.53,.66)),
}


def draw(stop,pose):
  g,m=EXPRESSIONS[pose]
  melon.cranium(m.jaw)
  if stop=='jaw':
    return
  import earfold
  earfold.cups()
  if stop=='ear':
    return
  sprig.whites(g)
  if stop=='white':
    return
  sprig.gaze(g)
  if stop=='iris':
    return
  sprig.lashes(g)
  if stop=='lash':
    return
  sprig.rims(g)
  if stop=='rims':
    return
  sprig.brows(g)
  if stop=='brows':
    return
  import specks
  specks.bridge()
  if stop=='tip':
    return
  specks.freckles()
  if stop=='sun':
    return
  laugh.cavity(m)
  if stop=='mouth':
    return
  laugh.teeth(m)
  if stop in ('enamel','face','grin'):
    return
  raise KeyError(stop)


def run(path,stop,pose='still',*args):
  start()
  draw(stop,pose)
  record(path,stop,'parts' in args)
  if 'profile' in args:
    layout(path/(stop+'.png'),(0,114,40),(49,48),[0,46,73,90],295)
  else:
    layout(path/(stop+'.png'),(0,76,0),(128,145),[0,-40,45,90],352)


if __name__=='__main__':
  path,*args=sys.argv[sys.argv.index('--')+1:]
  run(Path(path),*args)
