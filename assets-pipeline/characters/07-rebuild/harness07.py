"""Rest axes and skin for S154 Yuzu. Positions come from her own drawings."""
from mountain import LR,xyz,drawing,ease,lerp
from grip import RAYS,pt
from track_tools.bind import Layout,paint,mix,blend

RIG='YuzuRig'


def skeleton():
  bones=Layout()
  def add(name,p,q,parent='',steps=1):
    bones.add(name,xyz(p),xyz(q),parent,steps)
  add('Pelvis',(0.,426.,.0),(0.,361.,10.))
  add('Centre',(0.,361.,10.),(0.,266.,3.),'Pelvis',3)
  add('Rib',(0.,266.,3.),(0.,181.,-7.),'Centre',3)
  add('Neck',(0.,181.,-7.),(0.,122.,-8.),'Rib',2)
  add('Head',(0.,122.,-8.),(0.,39.,-7.),'Neck',2)
  for k,j in LR:
    def link(root,begin,end,parent='',steps=1):
      def side(p):
        x,y,z=p
        return j*x,y,z
      add(root+k,side(begin),side(end),parent,steps)
    link('Eye',(22.,93.4,45.),(22.,93.4,53.),'Head')
    hip=(46.,437.,0.)
    knee=(65.,655.,1.9)
    ankle=(90.,901.,-19.)
    toe=(96.,973.,48.)
    link('Thigh',hip,knee,'Pelvis',4)
    link('Shin',knee,ankle,'Thigh'+k,6)
    link('Foot',ankle,toe,'Shin'+k,3)
    link('Toe',toe,(99.,980.,94.),'Foot'+k)
    shoulder=(81.,213.,-6.)
    elbow=(109.,334.,-16.)
    wrist=(156.,458.,4.)
    link('Clavicle',(25.,191.,-3.),shoulder,'Rib')
    link('Upper',shoulder,elbow,'Clavicle'+k,4)
    link('Lower',elbow,wrist,'Upper'+k,5)
    link('Hand',wrist,(158.,503.,5.),'Lower'+k,3)
    for ray,joints in RAYS.items():
      parent='Hand'+k
      for i,(a,b) in enumerate(zip(joints,joints[1:])):
        def location(point):
          y,w,d,_=point
          return pt(j,w,y,d)
        name=ray+str(i)+k
        add(name,location(a),location(b),parent)
        parent=name
    tie=(67.,172.6,-61.75)
    link('Plait',(37.,95.,-39.),(50.,135.,-49.),'Head')
    link('Braid',(50.,135.,-49.),tie,'Plait'+k,2)
    link('Acorn',tie,(78.,211.,-80.),'Braid'+k,2)
    link('Hook',(43.,79.,24.),(35.,116.,18.),'Head')
    link('Flare',(40.,54.,42.),(65.,97.,24.),'Head')
    link('Fore',(12.,34.,51.),(28.,83.,45.),'Head')
    link('Side',(65.,325.,13.),(72.,372.,9.),'Centre')
    link('Vent',(94.,427.,2.),(107.,477.,-3.),'Thigh'+k)
    link('Hem',(64.,456.,18.),(66.,511.,39.),'Thigh'+k)
  return bones


def hair(bones,ob,x,y,f):
  if k:=ob.get('plait'):
    if y<117.:return mix('Head','Plait'+k,ease(y,91.,117.))
    return bones.arc('Braid'+k,ease(y,116.,151.))
  if k:=ob.get('knot'):return {'Braid'+k:1.}
  if k:=ob.get('puff'):return bones.arc('Acorn'+k,ease(y,173.,201.))
  if branch:=ob.get('branch'):
    return mix('Head',branch.replace(' ',''),ease(y,52.,109.))
  return {'Head':1.}


def arms(bones,ob,x,y,z):
  k=ob.get('arm') or ob.get('sleeve') or ob.get('grip')
  if ray:=ob.get('ray'):
    p=RAYS[ray]
    keys=['Hand'+k]+[ray+str(i)+k for i in range(3)]
    i=2 if y>p[2][0]-5. else (1 if y>p[1][0]-6. else 0)
    h=p[i][0]+(4.1 if i==0 else 0.)
    return mix(keys[i],keys[i+1],ease(y,h-5.,h+5.))
  if y>428.:return bones.arc('Hand'+k,ease(y,437.,473.))
  if y>274.:return bones.arc('Lower'+k,ease(y,302.,367.))
  weight=ease(y+.42*(x-81.),204.,251.)
  arm=bones.arc('Upper'+k,weight)
  return blend({'Rib':1.},arm,ease(x,49.,81.))


def body(bones,ob,x,y,z,k):
  if ob['seam']=='T':
    if y<146.:return bones.arc('Head',ease(y,151.,114.))
    return bones.arc('Neck',ease(y,198.,151.))
  if y<220.:
    return mix('Rib','Clavicle'+k,ease(x,44.,78.))
  if y<305.:return bones.arc('Rib',ease(y,304.,233.))
  host=bones.arc('Centre',ease(y,394.,321.))
  fold=.71*ease(x,44.,68.)*ease(y,309.,348.)*ease(y,372.,353.)
  return blend(host,{'Side'+k:1.},fold)


def legs(bones,ob,x,y,z):
  if k:=ob.get('shoe'):
    if not ob.get('rubber') and z<29. and y<937.:
      return bones.arc('Foot'+k,.49+.51*ease(y,899.,937.))
    return mix('Foot'+k,'Toe'+k,ease(z,31.,63.))
  if k:=ob.get('sock'):return bones.arc('Foot'+k,ease(y,872.,917.))
  if k:=ob.get('knee'):
    return bones.arc('Shin'+k,ease(y,624.-.211*z,695.-.207*z))
  k=ob.get('liner') or ob.get('fly')
  # The inner ridge stays at the pelvis. Distribute the outer turn farther down.
  start=414.+27.*ease(x,42.,4.)+10.*ease(z,26.,69.)
  end=519.-27.*ease(x,30.,90.)+9.*ease(z,25.,74.)
  turn=ease(y,start,end)
  if x<18.:turn*=ease(y,479.,521.)
  base=bones.arc('Thigh'+k,turn)
  if (ob.get('fly') or ob.get('liner')) and turn>=.68:
    out=ease(x,60.,101.)
    hems=mix('Hem'+k,'Vent'+k,out)
    catch=1. if ob.get('fly') else ease(y,548.,509.)
    return blend(base,hems,.79*ease(turn,.68,.99)*ease(x,18.,58.)*catch)
  return base


def underlay(ob,owner):
  # Join both layers just inside the bound edge. The visible lining
  # below it follows the thigh. No buried copy up at the waist.
  from shorts import edge,drape,tight
  from mountain import SCALE
  if not owner.name.startswith('AF Liner '):return
  j=1 if owner.get('liner')=='L' else -1
  for v in ob.data.vertices:
    row,col=divmod(v.index,65)
    s=col/64.
    t=row/52.
    bottom=tight(j,1.,s)
    seam=edge(s)[0]-1.15
    hem=xyz(drape(j,s,seam,-1.48))
    rise=lerp(seam,bottom[1],t)
    follow=xyz(tight(j,(rise-382.)/(bottom[1]-382.),s))
    p=hem.lerp(follow,ease(t,.0,.35)) if t<.35 else follow
    if ob.get('edgeOf'):p-=v.normal*(.74*SCALE)
    v.co=p
  ob.data.update()


def assign(scene,bones,rig):
  for ob in scene.objects:
    if ob.type!='MESH':continue
    owner=scene.objects[ob.get('edgeOf',ob.name)]
    tag=owner['seam']
    if tag=='AF':underlay(ob,owner)
    def weight(v):
      p=owner.data.vertices[v.index] if len(owner.data.vertices)==len(ob.data.vertices) else v
      x,y,z=drawing(p.co)
      k='L' if x>=0. else 'R'
      if tag in 'A B C D E F G H I J'.split():
        if tag=='D':return {'Eye'+k:1.}
        return {'Head':1.}
      if tag in 'K L M N O P QL QR R SL SR'.split():return hair(bones,owner,x,y,z)
      if tag in 'Y Z ZA ZB AC AL AM AN AO'.split():return arms(bones,owner,abs(x),y,z)
      if tag in 'T AA AB AD AE'.split():return body(bones,owner,abs(x),y,z,k)
      if tag=='AG':return {'Pelvis':1.}
      return legs(bones,owner,abs(x),y,z)
    paint(ob,rig,weight)
