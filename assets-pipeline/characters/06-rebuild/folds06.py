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
  # Use narrow intermediate swatches at diagonal boundaries. Keep both
  # original seam colours on shared vertices and preserve the back panel.
  bands={}
  def band(base,amount):
    level=round(amount*6.)
    if level==0:return base
    if level==6:return start+base
    if (base,level) not in bands:
      def blend(key):
        a,b=mesh.materials[base][key],inks[base][key]
        return '#'+''.join(f'{round((1-level/6)*u+level/6*v):02X}'
                           for u,v in zip(bytes.fromhex(a[1:]),bytes.fromhex(b[1:])))
      bands[base,level]=len(mesh.materials)
      mesh.materials.append(dye(blend('paint'),blend('shade')))
    return bands[base,level]
  for face in mesh.polygons:
    x,y,z=cast(face.center)
    if collar:
      if face.material_index==0 and y<149.+.14*z-.18*abs(x):
        face.material_index=band(0,ramp(149.,145.,y-.14*z+.18*abs(x)))
      elif face.material_index==0 and y>152.+.08*z:
        face.material_index=start+1
    elif z>0.:
      under=ramp(244.,250.,y-.0028*x*x)*ramp(267.,261.,y-.002*x*x)
      side=ramp(43.,53.,abs(x)-.19*(y-215.))*ramp(177.,187.,y)*ramp(252.,236.,y)
      neck=ramp(168.,162.,y+.19*abs(x))
      face.material_index=band(face.material_index,max(under,side,neck))


def tone(tag,v):
  x,y,z=cast(v.co)
  n=v.normal
  if tag=='A':
    # Follow the edge of the jaw. Leave the mouth and nose mask untouched.
    return ramp(110.,115.,y)*ramp(43.,39.,z)*ramp(.1,.47,-n.z)
  if tag=='V':
    return .72*ramp(151.,137.,y)*ramp(-26.,0.,z)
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
