"""Sora's contact colours, in S139 drawing coordinates before skinning."""
from tracing import cast,ramp
from colours import colour,gradient,dye
from plumb import REACH


def cloth(ob,collar):
  # Keep the original material split at the raglan seam, including the back.
  mesh=ob.data
  if collar:
    inks=[dye('#82C5AA','#57947F'),dye('#ADE6CB','#70AD99')]
  else:
    inks=[dye('#93D5B7','#65A28C'),dye('#163E30','#0B2B22')]
  start=len(mesh.materials)
  for ink in inks:mesh.materials.append(ink)
  for face in mesh.polygons:
    x,y,z=cast(face.center)
    if collar:
      if face.material_index==0 and y<149.+.14*z-.18*abs(x):
        face.material_index=start
      elif face.material_index==0 and y>152.+.08*z:
        face.material_index=start+1
    elif z>0.:
      under=246.+.0028*x*x<y<265.+.002*x*x
      side=abs(x)>48.+.19*(y-215.) and 181.<y<251.
      if under or side or (y<166.-.19*abs(x)):
        face.material_index=start+face.material_index


def tone(tag,v):
  x,y,z=cast(v.co)
  n=v.normal
  if tag=='A':
    # Follow the edge of the jaw. Leave the mouth and nose mask untouched.
    return ramp(110.,115.,y)*ramp(43.,39.,z)*ramp(.1,.47,-n.z)
  if tag=='V':
    return ramp(151.,137.,y)*ramp(-26.,0.,z)
  if tag=='AK':
    centre=REACH(y)[0]
    return ramp(270.,227.,y)*ramp(2.,12.,centre-abs(x))
  # Narrow warm occlusion along the stacked finger pads, on the palm side.
  along=-.321*n.x*(1 if x>0 else -1)-.947*n.y
  pad=-n.x*(1 if x>0 else -1)*.947+.321*n.y
  return ramp(426.,452.,y)*max(ramp(.47,.79,abs(along)),.76*ramp(.05,.53,pad))


def finish(actor):
  for ob in actor.children:
    if ob.get('outline'):continue
    tag=ob['section'].split()[0][2:]
    if tag in ('AH','AI'):
      cloth(ob,tag=='AI')
      continue
    if tag not in ('A','V','AK','AA','AB','AC','AD','AE','AF'):continue
    ink=ob.data.materials[0]
    day,dark=colour(ink['paint']),colour(ink['shade'])
    a,b=('#10392C','#09251F') if tag=='AK' else ('#DB8059','#AE533E')
    high,low=colour(a),colour(b)
    def swatch(v):
      value=tone(tag,v)
      return day.lerp(high,value),dark.lerp(low,value)
    gradient(ob,[swatch(v) for v in ob.data.vertices])
