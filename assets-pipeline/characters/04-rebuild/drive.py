"""04T03–04. Arm contours and the crease opposite the elbow."""
from math import cos,pi,sin,exp
from draft import Profile,fade,item,grid,ink,ticks,bezier,line,mix
from dyes import silk

# Height, medial and lateral rails, centre depth, front and back depths
ARM=Profile(
 (204.2,58.41,61.82,-6.4,-2.4,-11.13),(206,54.67,70.82,-7.49,6.4,-20.56),
 (214,53.29,84.7,-8.82,10.6,-25.94),(226,53.46,87.13,-9.94,11.05,-30.57),
 (242,57.44,89.38,-10.94,9.5,-30.76),(257,60.88,91.12,-11.74,9.51,-30.13),
 (270,63.58,92.66,-12.38,8.92,-29.54),(283,67.41,93.28,-12.84,5.36,-28.62),
 (298,71.43,95.72,-13.65,2.41,-28.43),(312,76.39,98.21,-14.42,1.06,-29.12),
 (321.9,78.33,101.33,-14.88,.57,-29.68),(329,79.74,103.37,-15.69,-1.05,-32.17),
 (338,82.11,105.41,-14.77,.734,-32.1),(351,83.73,110.74,-12.79,4.29,-31.32),
 (363,86.88,115.47,-10.98,6.51,-28.68),(377,91.55,118.54,-9.01,7.49,-25.01),
 (395,97.04,121.43,-6.41,7.76,-21.29),(409,101.57,123.16,-4.55,8.73,-19.28),
 (427,106.41,126.38,-3.16,9.53,-16.19),(446,109.48,129.32,-1.61,11.21,-14.21),
 (453,110.14,130.22,-.67,12.25,-14.68),(461,109.46,131,1.06,15.67,-14.36),
 (472,112.41,129.21,2.35,11.54,-7.72),(483,115.31,129.35,2.76,10.25,-5.7))


def section(j,h,a,loft=0):
  near,far,ax,fore,aft=ARM(h)
  s,c=sin(a),cos(a)
  x=(near+far)/2+s*(.5*(far-near)+loft)
  # Eccentric forearm, alternating anterior and posterior heads.
  tilt=.194*fade(461,371,h)*fade(243,314,h)-.342*fade(367,468,h)
  d=mix(ax,fore+loft if c>0 else aft-loft,abs(c)**.95)
  d+=tilt*s*(far-near)*.5
  h+=s*(2.29*fade(272,209,h)-2.29*fade(399,453,h))
  x+=.66*exp(-((h-330)/7.6)**2)*sin(3*a)
  return j*x,h,d


def draw(k,j):
  g=item('T03'+k+' Arm')
  heights=[204.2+103.8*t for t in ticks(21)[:-1]]
  heights+=[308+48*t for t in ticks(23)[:-1]]
  heights+=[356+127*t for t in ticks(22)]
  rows=[[section(j,h,2*pi*s) for s in ticks(40,True)] for h in heights]
  ob=grid(g,'Arm'+k,rows,silk('#FFDECF','#EAA394'),join=True,reverse=j>0,caps=True)
  ink(g,ob,.626,'#652B3B')
  for label,trace,radius in [
    ('Fold',[(331.6,-.753),(329.27,-.293),(329.06,.195),(327.1,.438)],.412),
    ('Triceps',[(313.56,2.67),(327.16,2.47),(331.71,2.99)],.331),
    ('Flexor',[(333.44,-.758),(339.12,-.15),(361.41,-.2)],.332)]:
    path=[section(j,*bezier(trace,t),.092) for t in ticks(15)]
    line(g,label+k,path,radius,silk('#CC817B'),
         widths=[.038+sin(pi*t)**1.19 for t in ticks(15)])
