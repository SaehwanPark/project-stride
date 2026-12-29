"""Two-part forefoot and horseshoe heel. Recessed chevrons do not lift the foot."""
import bmesh

from atelier import UNIT, geometry, grid, paper, rail, shell, spans, swatch
from road import section

# D and the two lateral limits as fractions of the local radius.
HEEL = [
  (-42,-.65,.65),(-39,-.81,.81),(-32,-.86,.86),(-21,-.87,.87),
  (-13,-.86,.86),(-2,-.82,.82),(5,-.75,.75),(10,-.68,.68)
]
TOE = [
  (11,.51,.69),(19,.24,.82),(33,.10,.87),(47,-.13,.91),
  (59,-.125,.93),(69,-.07,.93),(78,-.065,.94),(86,-.21,.93),
  (95,-.62,.92),(101,-.88,.91),(112,-.88,.87),(118,-.81,.79),
  (121,-.76,.67),(122,-.51,.57)
]
INSIDE = [
  (40,-.42,-.39),(44,-.67,-.23),(55,-.84,-.19),(68,-.9,-.17),
  (77,-.93,-.19),(84,-.89,-.31),(92,-.88,-.64),(97,-.84,-.83)
]


def pad(s,track,part):
  heel = part == 'Heel'
  def station(t,u):
    d = track[0][0] + t*(track[-1][0]-track[0][0])
    l,r = rail(track,d)
    a = l+(r-l)*u
    if heel:
      d -= (1-abs(2*u-1)**2.15)*30*t**1.3
    x,w,_,z = section(d)
    return d,x,w,z,a
  def point(t,u,h):
    d,x,w,z,a = station(t,u)
    # The outside flanks roll away from the road.
    edge = max(0,(abs(a)-.61)/.32)
    return paper(s*(x+w*a),min(980,z+h-edge**2*2.5),d)
  half = [(u,2.8) for u in spans(16)]
  ring = half + [(u,-3) for u,_ in reversed(half)]
  n = 32 if heel or part == 'Medial' else 56
  rows = [[point(t,u,h) for u,h in ring] for t in spans(n)]
  tag = '.L' if s>0 else '.R'
  group = '02G3 Rubber'
  body = grid(group,part+tag,rows,swatch('Rubber','#d8142d','#930d1c'),
              wrap=True,reverse=s>0)
  # Join individual end segments along the U, never span the recess with an n-gon.
  for index in (0,-1):
    r = rows[index]
    geometry(group,part+str(index)+tag,r,
             [(i,i+1,len(r)-2-i,len(r)-1-i) for i in range(len(half)-1)],
             body.data.materials[0],reverse=(s>0) != (index!=0))
  edge = shell(body,.58*UNIT,'#441622')
  # Do not superimpose the inverted contour on the road contact.
  mesh=bmesh.new()
  mesh.from_mesh(edge.data)
  bmesh.ops.delete(mesh,geom=[f for f in mesh.faces if f.normal.z>.38],context='FACES')
  for v in mesh.verts:
    v.co.z = max(v.co.z,0)
  mesh.to_mesh(edge.data)
  mesh.free()
  # Wrap the traction bars around each zone, with the point off centre.
  for i in range(1,1+int(n/4)):
    strips = []
    for f in (-.46,.46):
      ring = []
      for u in spans(10):
        kink = (.5-abs(u-.57))*5.5 + (u-.5)*1.8
        t = (i-.38)*4/n + (kink+f)/(track[-1][0]-track[0][0])
        ring.append(point(min(.995,t),.08+.84*u,3.))
      strips.append(ring)
    grid(group,part+'.groove.'+str(i)+tag,strips,swatch('Sipes','#ae132b','#630817'),
         reverse=s>0)


def pads(s):
  for track,name in ((HEEL,'Heel'),(TOE,'Push'),(INSIDE,'Medial')):
    pad(s,track,name)
