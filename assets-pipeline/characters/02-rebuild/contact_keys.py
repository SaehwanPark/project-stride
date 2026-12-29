"""Resolve the authored shoe trace between support poses, before Euler-free export.

A cubic through angular rotations alone cuts a chord across a planted foot.
Insert the contact constraints on the artist's mark, including the back foot at set.
"""
from dataclasses import astuple,replace
from math import ceil
from atelier import rail


def contact_marks(rows,name):
  if name in ('Set','Recover'):
    return rows
  profiles=[[(row[0],*astuple(row[i])) for row in rows] for i in range(1,6)]
  out=[]
  for row,next_row in zip(rows,rows[1:]):
    out.append(row)
    t=row[0]
    end=next_row[0]
    planted=[i for i in (4,5) if row[i].grounded and next_row[i].grounded]
    if not planted:
      continue
    for j in range(1,ceil(end-t)):
      time=t+j
      u=j/(end-t)
      pose=[time]
      for i,curve in enumerate(profiles,1):
        a,b=row[i],next_row[i]
        if i<4:
          v=type(a)(*rail(curve,time))
        elif i in planted:
          d=a.ahead+(b.ahead-a.ahead)*u
          if name=='Break' and end<=28.29:
            d=(.278 if i==4 else -.323)-4.2*(time*.01)**2
          v=replace(a,ahead=d,pitch=rail(curve,time)[2])
        else:
          # The other ankle is already in flight. Keep the free-foot arc.
          lo=next(k for k in range(len(curve)) if curve[k][0]==t)
          prev=lo-1 if lo>0 and not rows[lo-1][i].grounded else lo
          stop=lo+3 if lo+2<len(curve) and not rows[lo+2][i].grounded else lo+2
          v=type(a)(*rail(curve[prev:stop],time))
        pose.append(v)
      out.append(tuple(pose))
  return [*out,rows[-1]]
