"""J10 and J11. Individually drawn octagonal counters projected on the jersey."""
from math import pi
from grid08 import group,steps,fabric,mix
from tint08 import cell
from jersey08 import point


def corner(w,h,top,bottom):
  x=w*.5
  return [(-x+top,.0),(x-top,.0),(x,top),(x,h-bottom),
          (x-bottom,h),(-x+bottom,h),(-x,h-bottom),(-x,top)]


def letter(c,name,label,outer,inner,j,s,t):
  # On the back the viewer's left corresponds to Aki's left. Reverse
  # the projected x coordinate only, keeping both numerals right-reading.
  def spot(x,y):
    x=(x+s)*j
    y+=t
    lo,hi=.0,pi*.5
    for _ in range(12):
      a=mix(lo,hi,.5)
      sample=point(a if j>0 else pi-a,y)
      if sample[0]<abs(x):lo=a
      else:hi=a
    return x,y,sample[2]+1.08*j
  rows=[]
  for v in steps(7):
    line=[]
    for i in range(8):
      start=outer[i]
      stop=outer[(i+1)%8]
      a,b=inner[i],inner[(i+1)%8]
      for u in steps(13,False):
        x,y=(mix(mix(start[n],stop[n],u),mix(a[n],b[n],u),v) for n in range(2))
        line.append(spot(x,y))
    rows.append(line)
  fabric(c,name+' '+label,rows,cell('#FFF3F6','#D6BECB'),loop=True,aim=(0.,0.,j))


def print_kit(j):
  label='Chest' if j==1 else 'Back'
  c=group('J10' if j==1 else 'J11','Number '+label)
  top=219.4 if j==1 else 218.83
  height=54.38 if j==1 else 59.66
  def counter(w,h,y):
    return [(x,t+y) for x,t in corner(w,h,1.74,1.74)]
  letter(c,'Zero',label,corner(30.52,height,6.33,6.31),counter(11.83,height-18.73,9.365),
         j,-18.34,top)
  split=height*.494
  for first,h,t in [(True,split,top),(False,height-split,top+split)]:
    a,b=(6.31,3.87) if first else (3.87,6.31)
    lip=8.52 if first else 4.09
    letter(c,'Eight '+('top' if first else 'bottom'),label,corner(30.21,h,a,b),
           counter(11.9,h-12.61,lip),j,17.89,t)


def draw():print_kit(1)
