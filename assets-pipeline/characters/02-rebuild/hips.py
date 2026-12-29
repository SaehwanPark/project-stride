"""Two half-waist panels sharing a gusset before the separate leg tubes."""
from math import cos, exp, pi, sin
from atelier import UNIT, geometry, paper, rail, shell, swatch
from upper import polish

# S32 stations at the waist, greater trochanter and start of the inside seam.
HIP = [
  (371,61,76,-7),(385,67,79,-18),(398,75,82,-28),(409,81,83,-35),
  (424,85,83.7,-40),(439,90,85.2,-43),(451,93.5,86.1,-43.2),
  (462,96,86.6,-41.3),(473,99.4,87,-38.1)
]
# y, centre x, half breadth, front, rear
THIGH = [
  (481,51.4,49.2,88,-31.6),(492,52.2,49.4,90,-23.7),
  (504,54,48.1,91,-20.5),(520,55.5,46.7,91,-20),
  (536,56.7,45.3,90,-19.6),(553,57.6,44.9,87.8,-18.7),
  (571,58,42.6,84.6,-17.8),(590,59.4,38.6,79.2,-15.4),
  (609,60.6,35,72.5,-12.7),(625,62.8,30.8,68,-10.6),
  (637,64.5,28.3,66.4,-9.6),(645,65.5,27.8,65.1,-9.1),
]


def crest(y,a,side,pad):
  w,f,b = rail(HIP,y)
  s,c = sin(a),cos(a)
  # Rise at the crotch. The top of the seam sits inside the thigh silhouette.
  spread = max(0,min(1,(y-412)/61))
  profile = (f+b)/2 + c*((f-b)/2+pad)
  profile -= (11 if c>0 else -12)*exp(-(s/.30)**2)*spread**2
  if c > 0:
    profile += 8.6*exp(-((s-.32)/.23)**2)*spread**2
  height = y + (6 if c>0 else -3)*exp(-(s/.5)**2)*spread
  return paper(side*(w+pad)*s,height,profile)


def thigh(y,a,side,pad=0):
  x,w,f,b = rail(THIGH,y)
  s,c = sin(a),cos(a)
  forward = (f+b)/2 + c*((f-b)/2 + pad)
  # The medial and lateral heads of the quadriceps approach different heights.
  inner = exp(-((s+.71)/.3)**2 - ((y-606)/23)**2)
  outer = exp(-((s-.84)/.32)**2 - ((y-566)/43)**2)
  x += (w+pad)*s + 1.45*outer - 1.8*inner
  forward += 3.7*inner + 2.3*outer + 1.7*s
  if c>0:
    forward += (1+c)*2.35*exp(-((y-652)/16)**2-(s/.46)**2)
  return paper(side*x,y,forward)


def seam(side,pad):
  top = [crest(473,i*pi/32,side,pad) for i in range(33)]
  a,b = top[-1],top[0]
  for i in range(1,16):
    t = i/16
    p = a.lerp(b,t)
    p.z -= UNIT*13.7*sin(pi*t)**.7
    top.append(p)
  return top


def divide(side,pad):
  for y,*_ in HIP[:-1]:
    yield [crest(y,q*pi/32,side,pad) for q in range(33)]
  join = seam(side,pad)
  yield join
  for y,amount in ((484,.5),(491,.82),(502,1)):
    row = []
    for i in range(48):
      t = (i-4)*pi/24
      end = thigh(y,t,side,pad)
      row.append(join[i].lerp(end,amount))
    yield row


def fork(pad=0, cuffs=(), mat=None, name='Practice.short', part='02C1 Hips'):
  points, faces, cache = [],[],{}
  def index(point):
    key = tuple(round(a,6) for a in point)
    if key not in cache:
      cache[key] = len(points)
      points.append(point)
    return cache[key]
  for side in (1,-1):
    prev = []
    rows = list(divide(side,pad))
    if cuffs:
      rows.extend(cuffs(side))
    for row in rows:
      ids = [index(v) for v in row]
      if prev:
        for j in range(len(prev) if len(prev)==48 else 32):
          a,b = j,(j+1)%48
          face = (prev[a],ids[a],ids[b],prev[b])
          faces.append(face if side>0 else tuple(reversed(face)))
      prev = ids
  ink = mat or swatch('Practice.plum','#552132','#341527')
  ob = geometry(part,name,points,faces,ink)
  polish(ob)
  shell(ob,UNIT*.83,'#39131f')
  return ob
