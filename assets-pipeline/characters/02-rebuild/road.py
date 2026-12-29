"""Moulded midsole. Heel, inner arch and toe roll follow the S32 side view."""
from atelier import UNIT, grid, paper, rail, shell, swatch

# D, centre, radius, rim, rubber contact. The red outsole itself is 3 units.
BASE = [
  (-43,102.5,1,945,946),(-42,102.5,9,942,952),(-40,102.5,16,940,960),
  (-35,102.5,23.7,939,970),(-29,102.5,27.6,941,977),(-22,103,29,943,980),
  (-15,103,29.6,944,980),(-3,103,29.1,945,980),(11,103.4,27,944,978),
  (24,104,24.5,945.5,974),(33,104.6,24.9,949,973),(46,105,27.9,955,977),
  (59,106,32,959,980),(72,107,34.2,960.3,980),(84,107.6,34.5,959.2,980),
  (94,107.4,33,957,978),(104,106.5,29,953,974),(111,105.2,24.3,949,969),
  (116,103,17.2,945,963),(119,101.5,11.1,942,957),
  (121,100,6,942,952),(122,100,1.3,944,949)
]
CUT = [(0,.08),(.78,.08),(.9,.045),(.93,0),(.957,.055),(.948,.20),
       (.974,.28),(.971,.34),(.934,.42),(.95,.49),(.998,.63),(1,.7),
       (.972,.84),(.89,.96),(.72,1),(.45,1),(0,1)]
SECTIONS = sorted(set([p[0] for p in BASE]+list(range(-38,120,4))))


def section(d):
  x,r,a,b = rail(BASE,d)
  return x,r,a,max(a+1,b-3)


def foam(s):
  def ring(d):
    x,r,a,b = section(d)
    side = CUT + [(-u,t) for u,t in CUT[-2:0:-1]]
    return [paper(s*(x+r*u),a+(b-a)*t,d) for u,t in side]
  tag = '.L' if s>0 else '.R'
  ob = grid('02G2 Midsole','Rocker'+tag,[ring(d) for d in SECTIONS],
            swatch('Foam','#fff0d4','#cea18b'),wrap=True,close=True,reverse=s<0)
  for f in ob.data.polygons:
    if f.index//32 >= len(SECTIONS)-1:
      continue
    band = f.index%32
    if band in (6,7,24,25):
      f.material_index = 1
  ob.data.materials.append(swatch('Seat','#edc9a7','#ad7963'))
  shell(ob,.84*UNIT,'#47191c')
