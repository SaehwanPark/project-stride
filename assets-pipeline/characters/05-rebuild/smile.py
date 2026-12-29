"""05H–J. Two small nose marks, a wide upturned line and a continuous tooth band."""
from dataclasses import dataclass
from math import exp,sin,pi
from marks import SIDES,piece,cloth,cord,even,path,ease,blend
from cheek import skin,hinge
from lacquer import paint


def nose():
  c=piece('H Bridge')
  for k,j in SIDES:
    trail=[(.93,142.26),(1.91,140.62),(3.17,140.18),(3.98,140.76)]
    rows=[]
    for v in even(4):
      row=[]
      for u in even(29):
        x,y=path(trail,u)
        y+=(v-.56)*(.82*sin(pi*u)**.82+.021)
        row.append((j*x,y,skin(x,y)+.239))
      rows.append(row)
    cloth(c,'Naris'+k,rows,paint('#532312'),inward=j>0)
  trail=[(-.82,132.48),(-.91,135.28),(-.91,137.16),(-.71,137.61)]
  pts=[]
  u=even(26)
  for t in u:
    x,y=path(trail,t)
    pts.append((x,y,skin(x,y)+.216))
  cord(c,'Dorsal',pts,[.39*(.031+sin(pi*f)**.75) for f in u],paint('#ED9854'))


@dataclass(frozen=True)
class Mouth:
  half: float=10.63
  smile: float=-.049
  open: float=.031
  jaw: float=0
  slant: float=.13
  bite: float=0
  lower: float=0
  form: float=1


GRIN=Mouth(18.2,1.72,9.27,.233,-.34,.432,.54,.827)


def border(t,m):
  u=t*2-1
  s=abs(u)
  x=u*m.half
  peak=.069+.18*exp(-(u/.271)**2)-.28*exp(-((s-.36)/.267)**2)
  bow=blend(ease(m.open,0,3.4),peak,.026)
  edge=152.07-.43*m.open-s**2.17*m.smile+u*m.slant+bow
  gap=(max(.00006,1-s**(2.28/m.form))**(.876*m.form))*m.open
  return x,edge,edge+gap


def ribbon(c,label,m,outline,ink,d,n=4):
  rows=[]
  for v in even(n):
    row=[]
    for t in even(68):
      x,a,b=border(t,m)
      h=blend(v,*outline(t*2-1,a,b))
      row.append(hinge(x,h,skin(x,h)+d,m.jaw))
    rows.append(row)
  return cloth(c,label,rows,paint(ink),inward=True)


def outline(m):
  c=piece('I Smile')
  def stroke(u,a,b):
    s=abs(u)
    w=.82-.31*ease(s,.35,.9)+.293*ease(s,.87,.97)
    return a-.493*w,b+.54*w
  ribbon(c,'Mouth pen',m,stroke,'#33110E',.323,13)
  for part,j in SIDES:
    # Each corner runs under the end of the independent lip line.
    points=[]
    widths=[]
    for t in even(18):
      x,a,b=border(.5+j*(.425+t*.096),m)
      h=a-.683*t*t
      points.append(hinge(x,h,skin(x,h)+.381,m.jaw))
      widths.append(.04+(.18+.509*ease(m.smile,-.2,1.7))*sin(t*pi)**.72)
    cord(c,'Dimple'+part,points,widths,paint('#461712'))
  under=[]
  _,_,bottom=border(.5,m)
  for h in even(4):
    row=[]
    for t in even(22):
      x=(2*t-1)*(3.477+1.75*ease(m.smile,.4,1.69))
      y=bottom+2.489+(.78+1.14*h)*sin(pi*t)**.91
      row.append(hinge(x,y,skin(x,y)+.26,m.jaw))
    under.append(row)
  cloth(c,'Lower glint',under,paint('#8F3D20'),inward=True)


def enamel(m):
  c=piece('J Teeth')
  # Constant connectivity. A closed mouth folds the enamel behind the lip.
  show=ease(m.open,.08,1.57)
  ribbon(c,'Velvet',m,lambda u,a,b:(a,b),'#542024',.247+.165*show,12)
  def tongue(u,a,b):
    tip=1-.461*ease(abs(u),.823,.26)+.048*exp(-(u/.12)**2)
    return blend(min(1,tip),a,b),b
  ribbon(c,'Tongue',m,tongue,'#D56860',.212+.302*show,8)
  def heights(u,a,b):
    s=abs(u)
    taper=ease(s,.966,.761)
    notch=.031*exp(-((s-.63)/.032)**2)
    return taper,blend(m.bite*(1-notch),a,b),blend(1-m.lower,a,b)
  def top(u,a,b):
    f,h,_=heights(u,a,b)
    return a,blend(f**.39,a,h)
  def floor(u,a,b):
    f,_,h=heights(u,a,b)
    return blend(f**.43,b,h),b
  def seam(u,a,b):
    f,h,k=heights(u,a,b)
    f*=ease(m.bite+m.lower,.859,.951)
    return blend(f,a,h-.081),blend(f,a,k+.082)
  ribbon(c,'Seam',m,seam,'#AB8375',.213+.345*show)
  for key,func,col in [('Above',top,'#FBF3EE'),('Below',floor,'#FFF7EF')]:
    visible=show*ease(m.bite if key=='Above' else m.lower,.011,.069)
    o=ribbon(c,'Enamel'+key,m,func,col,.205+.415*visible,7)
    o.data.materials.append(paint('#E4D3CF'))
    for i,p in enumerate(o.data.polygons):
      if (i//68==0 and key=='Above') or abs(i%68-33.5)>24:
        p.material_index=1
