"""03. Slanted, chamfered race lettering fitted to the front and back."""
from math import asin,pi
from drafting import along,mix,part,pigment,surface
from body import SHIRT,knit
from jersey import CLOUD,GULL

# (level, left, right) in a 26 x 46 block. Cut the counter of the zero
# out of the mesh so it shows actual blue fabric on both faces.
ZERO=[
 [(0,5,21),(5,0,26),(7.6,0,26)],
 [(7.6,0,9.5),(9.4,0,7.9),(36.6,0,7.9),(38.4,0,9.5)],
 [(7.6,16.5,26),(9.4,18.1,26),(36.6,18.1,26),(38.4,16.5,26)],
 [(38.4,0,26),(41,0,26),(46,5,21)]]
THREE=[
 [(0,5,21),(5,0,26),(7.4,0,26)],
 [(7.4,0,9.1),(9.2,0,7.58),(12,0,7.58)],
 [(7.4,16.76,26),(9.2,18,26),(17.7,18,26),(19.16,16,25),(23,14,21.47)],
 [(19.16,7.3,16),(23,7.3,14),(26.84,7.3,16)],
 [(23,14,21.47),(26.84,16,25),(28.3,18,26),(36.8,18,26),(38.6,16.76,26)],
 [(34,0,7.58),(36.8,0,7.58),(38.6,0,9.1)],
 [(38.6,0,26),(41,0,26),(46,5,21)]]


def number():
  group=part('03W04 Number')
  for back,label in [(False,'Lead'),(True,'Chase')]:
    for symbol,base,digit in [(ZERO,-29,'0'),(THREE,3.73,'3')]:
      for dark in (True,False):
        colors=('#122354','#0E1C45') if dark else (GULL,CLOUD)
        offset=.79 if dark else 1.25
        def at(k,x):
          y=(220.15 if not back else 220.95)+k+(1.32 if dark else 0)
          x=base+x+(23-k)*.108+(.29 if dark else 0)
          a=asin(x/SHIRT(y)[0])
          return knit(y,a+(pi if back else 0),offset)
        for i,stroke in enumerate(symbol):
          rows=[]
          for l,r in zip(stroke,stroke[1:]):
            for u in along(1+int((r[0]-l[0])/2.6))[:-1]:
              y,a,b=(mix(j,k,u) for j,k in zip(l,r))
              rows.append([at(y,mix(a,b,t)) for t in along(9)])
          y,a,b=stroke[-1]
          rows.append([at(y,mix(a,b,t)) for t in along(9)])
          token=label+'.'+digit+('.Depth' if dark else '.Ink')+str(i)
          surface(group,token,rows,pigment(*colors),zone='tank')
