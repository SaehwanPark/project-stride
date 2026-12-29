"""Tiny two-tone stroke on the profile ridge. Nothing baked into the cheek."""
from mountain import part,Stroke,net,sweep
from peach import onface
from midsun import paint


def fleck():
  c=part('H','Bridge')
  for tag,colour,d in [
    ('Nose','#924525',[(110.71,-.49,.09),(112.43,-.88,.51),
                       (114.23,-.91,.65),(115.76,-.02,.034)]),
    ('Light','#FFF5D5',[(105.07,1.07,.08),(107.1,.73,1.01),(109.4,.33,.17)])]:
    line=Stroke(*d)
    strips=[]
    for t in sweep(18):
      v=d[0][0]+t*(d[-1][0]-d[0][0])
      u,r=line(v)
      strips.append([onface(u+s*r,v,.397) for s in (-1.,0.,1.)])
    net(c,tag,strips,paint(colour))
