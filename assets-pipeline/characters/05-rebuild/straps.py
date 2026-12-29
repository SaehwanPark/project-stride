"""05AT–AX. White and blue tape, side panels and two crossing shoulder bands."""
from math import pi,sin,cos,asin,exp
from marks import piece,even,cloth,ease,blend,Rail,cord,keyline
from cut import BLACK,BLACK_LOW,BLUE,IVORY,EDGE,shirt,section,ring,widths,END
from lacquer import paint


def shoulder():
  c=piece('AT Shoulder stripes')
  for j,k in [(1,'L'),(-1,'R')]:
    for label,a,b,hue,low in [('White',-.26,10.5,IVORY,'#C7C0B3'),('Blue',.39,7.54,BLUE,'#113898')]:
      rows=[]
      for v in even(11):
        row=[]
        for u in even(19):
          y=198.1+7.94*u+blend(v,a,b)
          row.append(section(y,1,j,u,.51 if label=='White' else .839))
        rows.append(row)
      cloth(c,'Stripe'+label+k,rows,paint(hue,low),inward=j>0,jersey=1)


# Inner black edge, outer black edge, royal blue and ivory margins.
LINE=Rail([(267,1.357,1.39,1.39,1.39),
           (279,1.22,1.47,1.47,1.47),(296,1.04,1.38,1.38,1.388),
           (315,.823,1.224,1.224,1.273),(331,.729,1.187,1.187,1.34),
           (352,.604,1.061,1.061,1.346),(362,.608,1.04,1.04,1.307),
           (376,.656,1.031,1.109,1.334),(403,.756,1.011,1.192,1.339),
           (422,.8,1.012,1.198,1.342),(449,.894,1.08,1.198,1.335)])


def flank(index,code):
  name,hue,low,start=[('Graphite',BLACK,BLACK_LOW,274),('Royal',BLUE,'#14377C',362),
                      ('Pearl',IVORY,'#CFC7B9',294)][index]
  c=piece(code+' '+name)
  for j,k in [(1,'L'),(-1,'R')]:
    for f,label in [(1,'A'),(-1,'B')]:
      rows=[]
      for t in even(101):
        y=blend(t,start,END)
        lo,hi=LINE(y)[index:index+2]
        row=[]
        shift=.057*sin(pi*ease(y,274,END)) if f<0 else 0
        for v in even(14):
          a=blend(v,lo-.008*ease(t,0,.07),hi+.006*ease(t,0,.07))+shift
          if index==0:
            a+=.045*ease(y,284,274)
          row.append(shirt(j*a if f>0 else pi-j*a,y,.673-.067*index))
        rows.append(row)
      cloth(c,name+label+k,rows,paint(hue,low),inward=j*f>0,jersey=1)


def cross(j,code):
  from math import sqrt
  c=piece(code+(' Over' if j<0 else ' Under'))
  # Rear view. Kai's right shoulder (j=-1) passes over the other strap.
  def location(t,v,depth):
    d=1-2*v
    y=blend(t,195.94-2.66*d,278.77-7.34*d)-7.63*sin(t*pi)
    radius=widths(y)[0]
    inner,outer=ring(y,-1)
    x=blend(t,40.79-7.83*d,-68.93-2.44*d)
    x=min(radius*sin(outer),max(-radius*sin(outer),x))
    if y<201.69:
      x=max(x,radius*sin(inner))
    angle=pi-asin(j*x/radius)
    lift=1.823*exp(-(x/17.44)**4) if j<0 else 0
    offset=depth+lift+.341*sin(pi*v)
    return shirt(angle,y,offset)
  rows=[]
  # The long edges turn in toward the vest. Keep the near strap above
  # the lower one through the full width of the crossing.
  for t in even(92):
    top=[location(t,v,1.47) for v in even(15)]
    back=[location(t,v,.094) for v in reversed(even(15))]
    rows.append(top+back)
  label='Top band' if j<0 else 'Inside band'
  ob=cloth(c,label,rows,paint(BLACK,BLACK_LOW),wrap=True,inward=j<0,seal=True,sash=j)
  keyline(c,ob,.258,'#180F13')


def tails():
  c=piece('BB Lower seam')
  for name,y,size,hue in [('Bottom',END,.904,'#CB8003'),('Stitch',END-5.17,.278,'#C2800A')]:
    pts=[shirt(pi*2*t,y,.44) for t in even(207)]
    o=cord(c,name,pts,size,paint(hue,'#8C4A06'),n=10,jersey=1)
    if name=='Bottom':
      keyline(c,o,.49,'#562911')
  for j,k in [(1,'L'),(-1,'R')]:
    rows=[]
    for t in even(19):
      row=[]
      for v in even(17):
        a=blend(v,1.261,1.543)
        y=blend(t,276.54+2.84*v,280.33)
        row.append(shirt(pi-j*a,y,.738))
      rows.append(row)
    cloth(c,'Set'+k,rows,paint(BLACK,BLACK_LOW),inward=j<0,jersey=1)
