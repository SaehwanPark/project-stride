"""04S128. A rig built on Ren's drawing coordinates and her actual tread."""
from draft import point,PAIR
from track_tools.bind import Layout
from grasp import RAYS,basepoint

# The deltoid, wrist end and toe are marks on S124–126. +X is the athlete's left.
ROOTS={
  'Pelvis': (0,421,-6.1),'Core':(0,338,-2.3),'Rib':(0,278,-4.18),
  'Neck':(0,201,1.38),'Head':(0,142,7.11),'Top':(0,68,-3.41)}
LIMBS={
  'Blade':(16,211,-4.87),'Arm':(69.36,222.18,-10.13),
  'Elbow':(91.37,329.23,-15.4),'Hand':(120.82,460.43,1.46),
  'Palm':(127.8,512.83,4.37),
  'Thigh':(39.13,426.21,-6.14),'Shin':(70.38,646.09,4.41),
  'Foot':(106.59,922.55,-12.06),'Toe':(111.44,986.97,47.86),
  'Front':(112.01,982.15,84.97)}
FAN_NODES={
  'Skylight':[(0,58,-8),(0,34,-24),(0,14,-42)],
  'WingL':[(4.78,61,-11),(30.16,54,-40.03),(52.14,45.67,-69.9)],
  'WingR':[(-4.78,61,-11),(-30.16,54,-40.03),(-52.14,45.67,-69.9)]}
# Shoulder front, outside of each shoulder, back quarter and the back itself.
DRAPE=[
  ('Fore',(.01,211,27),(0,225,43)),('Point',(19,202,24),(44,219,39)),
  ('Edge',(43,196,-6),(93.37,216,-8)),('Turn',(29,192,-23),(54,221,-52)),
  ('Trail',(0,188,-33),(0,222,-57))]


def reflect(values,j):
  x,h,d=values
  return point((x*j,h,d))


def build():
  plan=Layout()
  for source,target,segments,parent in [
      ('Pelvis','Core',1,''),('Core','Rib',3,'Pelvis'),('Rib','Neck',3,'Core'),
      ('Neck','Head',3,'Rib'),('Head','Top',2,'Neck')]:
    plan.add(source,point(ROOTS[source]),point(ROOTS[target]),parent,segments)
  for suffix,j in PAIR.items():
    for name,end,parent,segments in [
        ('Blade','Arm','Rib',2),('Arm','Elbow','Blade',5),('Elbow','Hand','Arm',5),
        ('Hand','Palm','Elbow',3),('Thigh','Shin','Pelvis',4),('Shin','Foot','Thigh',6),
        ('Foot','Toe','Shin',3),('Toe','Front','Foot',1)]:
      prev=parent if parent in ROOTS else parent+suffix
      plan.add(name+suffix,reflect(LIMBS[name],j),reflect(LIMBS[end],j),prev,segments)
    for digit,marks in RAYS.items():
      stations=[point(basepoint(j,h,u,v)) for h,u,v,r in marks]
      prev='Hand'+suffix
      for i in [1,2,3]:
        name=digit+str(i)+suffix
        plan.add(name,stations[i],stations[i+1],prev)
        prev=name
    chain=[(32.41,112,28.77),(32.59,137,24.63),(31.19,162.5,23.52),
           (30.44,180.41,24.95),(26.46,191.01,27.93)]
    prev='Head'
    for n,(a,b) in enumerate(zip(chain,chain[1:])):
      name='Temple'+str(n)+suffix
      plan.add(name,reflect(a,j),reflect(b,j),prev,2)
      prev=name
    for tag,a,b in DRAPE:
      if tag in ('Trail','Fore') and j<0:
        continue
      n=tag+('' if tag in ('Trail','Fore') else suffix)
      plan.add('Gilt'+n,reflect(a,j),reflect(b,j),'Rib')
  for name,track in FAN_NODES.items():
    a,b,c=[point(x) for x in track]
    plan.add(name,a,b,'Head')
    plan.add(name+'Tip',b,c,name)
  return plan
