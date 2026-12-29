"""08U. A single pink enamel clip over Aki's own left temple."""
from math import pi,sin,cos
from grid08 import group,fabric,lining,mix,steps,gate
from tint08 import cell,tints,rgb


def bend(u,v,r):
  h=.00483*u*u
  z=r-h+.375*v
  return 52.98+.474*u+.882*z,59.72-.19*u+v,31.53-.882*u+.474*z


def draw():
  c=group('U','Enamel barrette L')
  def rim(u,v,r):
    edge=[]
    for i,(j,k) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
      for s in steps(7):
        a=(i+s)*pi*.5
        l=j*(u-1.29)+1.29*cos(a)
        m=k*(v-1.29)+1.29*sin(a)
        edge.append(bend(l,m,r))
    return edge

  shell=[rim(*params) for params in [(19.63,6.53,-4.4),(20.22,7.42,.4),(20.1,7.16,3.11),
                                     (19.48,6.46,4.27),(18.7,5.83,4.39)]]
  bar=fabric(c,'Clasp',shell,[cell('#7C1437','#511130'),cell('#DE225E','#901844'),
             cell('#FF538C','#DB2559'),cell('#FF8DB7','#F54685')],loop=True,
             row08='pin',side08='L')
  for f in bar.data.polygons:f.material_index=f.index//len(shell[0])
  lining(c,bar,.59)
  enamel=[]
  day=[]
  dark=[]
  base=rgb('#FA2E79')
  sheen=rgb('#FFA6C8')
  for p in steps(18):
    row=[]
    for q in steps(37):
      u,v=mix(-19.,19.,q),mix(-6.,6.,p)
      r=4.44+.34*sin(p*pi)
      row.append(bend(u,v,r))
      stroke=gate(q+.251*p,.215,.204)*.42+gate(p,.286,.05)*.28
      day.append(mix(base,sheen,stroke))
      dark.append(mix(rgb('#D82360'),rgb('#FF5A94'),stroke))
    enamel.append(row)
  gloss=fabric(c,'Enamel Clip',enamel,cell('#FA2E79','#D82360','wash'),aim=(1.,.0,.48),
               row08='pin',side08='L')
  tints(gloss,day,dark)
