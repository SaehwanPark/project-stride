"""05AZ/BA. Cut the block numerals to the widths of the two original bibs."""
from math import pi,asin
from marks import piece,cloth,even,blend
from cut import shirt,widths,BLACK,BLACK_LOW
from lacquer import paint


def number(front,code):
  label='Chest' if front else 'Back'
  group=piece(code+' '+label+' 05')
  w,h,y=(62.17,44.93,246.39) if front else (53.34,47.39,257.41)

  def surface(a,b):
    x=(a/62-.5)*w
    t=y+h*b/45
    angle=asin(x/widths(t)[0])
    return shirt(angle if front else pi+angle,t,1.041)

  def quad(n,p,q,r,s):
    rows=[]
    for v in even(10):
      row=[]
      for u in even(7):
        a,b=[blend(v,blend(u,x0,x1),blend(u,x3,x2)) for x0,x1,x2,x3 in zip(p,q,r,s)]
        row.append(surface(a,b))
      rows.append(row)
    cloth(group,label+str(n),rows,paint(BLACK,BLACK_LOW),inward=True,jersey=1)

  outer=[(6,0),(22,0),(28,6),(28,39),(22,45),(6,45),(0,39),(0,6)]
  inner=[(10.4,8.2),(17.6,8.2),(18.6,9.2),(18.6,35.8),
         (17.6,36.8),(10.4,36.8),(9.4,35.8),(9.4,9.2)]
  for i in range(8):
    k=(i+1)%8
    quad(i,outer[i],outer[k],inner[k],inner[i])
  # The two ends are square, with diagonal joins on the outer corners.
  quad(8,(34,0),(62,0),(62,8.32),(43.51,8.32))
  quad(9,(34,0),(43.51,8.32),(43.51,16.94),(34,19.86))
  quad(10,(34,19.86),(43.51,16.94),(43.51,25.51),(39.66,25.51))
  quad(11,(43.51,16.94),(55.72,16.94),(52.47,25.51),(43.51,25.51))
  quad(12,(55.72,16.94),(62,23.22),(62,38.99),(52.47,25.51))
  quad(13,(52.47,25.51),(62,38.99),(56.24,45),(52.47,36.79))
  quad(14,(43.35,36.79),(52.47,36.79),(56.24,45),(39.94,45))
  quad(15,(34,31.67),(43.35,31.67),(43.35,36.79),(34,39.17))
  quad(16,(34,39.17),(43.35,36.79),(39.94,45),(34.03,39.22))
