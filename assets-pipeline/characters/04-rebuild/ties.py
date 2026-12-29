"""04X08–10. Overlay, lace hole strips, lacing and bow."""
from math import pi,sin,cos,exp
from draft import Profile,grid,line,ink,bezier,ticks,mix,item
from dyes import silk
from upper import cap

RIM='#C8ADC1'
LACE='#FFFDFD'
GUIDE=Profile(
 (1,.506),(8,.643),(16,.647),(35,.611),(47,.544),(55,.469),(62,.307))


def inset(j,d,u,r):
  # The tongue lies slightly above the blank vamp, folding over the binding.
  if d>=11:
    return cap(j,d,u,r)
  x,h,a=cap(j,11,u,r)
  rise=8.96*(11-d)/10
  return (x,h-rise,d)


def tongue(k,j):
  g=item('X08'+k+' Tongue')
  rows=[]
  for t in ticks(34):
    row=[]
    for s in ticks(25):
      u=2*s-1
      d=mix(1.09+4.81*u*u,61.75-2.75*u*u,t)
      row.append(inset(j,d,u*.611,1.48+1.22*(1-t)))
    rows.append(row)
  ob=grid(g,'Tongue'+k,rows,silk('#F0E3EC','#BCA4BF'),reverse=j>0)
  ink(g,ob,.418,'#5E435E')
  line(g,'TipTongue'+k,rows[0],.964,silk('#FFFBFC','#977B97'),count=9)


HEIGHTS=[12.44,20.42,28.89,37.27,45.78,54.97]


def eye(j,side,d,relief=2.37):
  return cap(j,d,side*GUIDE(d)[0],relief)


def eyelets(k,j):
  g=item('X09'+k+' Rail')
  for side in [1,-1]:
    rows=[]
    for t in ticks(38):
      d=mix(8.37,61.83,t)
      rows.append([cap(j,d,side*(GUIDE(d)[0]+mix(-.112,.193,s)),1.848) for s in ticks(7)])
    tongue=grid(g,'Rail'+str(side)+k,rows,silk('#F0ECF7','#BFA1C1'),reverse=side*j>0)
    ink(g,tongue,.348,'#765674')
    line(g,'Line'+str(side)+k,[r[-1] for r in rows],.376,silk('#B69DB3'),count=6)
    for i,h in enumerate(HEIGHTS):
      ring=[]
      for t in ticks(18):
        a=pi*2*t
        ring.append(cap(j,h+2.07*sin(a),side*(GUIDE(h)[0]+.077*cos(a)),2.314))
      line(g,'Tie'+str(side)+str(i)+k,ring,.651,silk('#885E81'),count=6)


def interlace(k,j):
  g=item('X10'+k+' Lace')
  for i,d1 in enumerate(HEIGHTS):
    d2=HEIGHTS[min(len(HEIGHTS)-1,i+1)]
    for side in ([-1,1] if d2!=d1 else [1]):
      cord=[]
      for t in ticks(22):
        d=mix(d1,d2,t)
        u=side*(2*t-1)*GUIDE(d)[0]
        height=2.21+sin(t*pi)**.82*(.713+(1.94 if side>0 and d2!=d1 else 0))
        cord.append(cap(j,d,u,height))
      ob=line(g,'Lace'+str(side)+str(i)+k,cord,1.018,silk(LACE,'#AE8FA9'),count=9)
      ink(g,ob,.324,'#70485E')


def knot(k,j):
  group=item('X11'+k+' Bow')
  knot=(109.14,925.11,14.17)
  def mark(name,points,r,segments=28):
    path=[]
    for t in ticks(segments):
      x,h,z=bezier(points,t)
      path.append((j*x,h,z))
    o=line(group,name+k,path,r,silk('#FFFCFF','#B591B2'),count=10)
    ink(group,o,.33,'#63405F')
  for side in [1,-1]:
    suffix=str(side)
    x,h,z=eye(1,side,HEIGHTS[0],3.1)
    mark('Cinching'+suffix,[(x,h,z),(x,925.31,13.56),knot],1.27)
    root=knot[0]
    mark('Loop'+suffix,[knot,(root+9*side,915.13,8.98),(root+26*side,912,19.52),
                        (root+17.32*side,931.88,21.16),(root+9*side,922.42,18),knot],1.26)
    mark('Ends'+suffix,[knot,(root+11*side,920.12,22.58),
                        (root+22*side,928.37,23.96),(root+20.86*side,945.43,25.06+side*3.15)],1.134)
  mark('Turn',[(105.76,925.48,14.09),(108.65,923.31,15.66),(112.14,925.15,14.49)],
       2.68,8)
