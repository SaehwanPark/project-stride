"""08E–G. A taper over the outer corner and one clean, deliberately level brow."""
from math import pi,sin
from grid08 import Rail,BOTH,steps,fabric,group,mix,gate
from aperture import border,sclera
from tint08 import cell
from wedge import surface

WINE='#2D0B1C'
TAPER=Rail((.0,.36),(.053,1.52),(.21,2.72),(.43,3.28),(.77,4.11),(.96,3.43),(1.,2.23))


def stripe(look,r,s):
  x,y,_=border(look,r)
  width=TAPER(r)[0]*(1.-.319*look.shut)
  return x,y+(s-.713+.265*look.shut)*width


def top(look):
  c=group('E','Liner')
  for k,j in BOTH:
    rows=[]
    for s in steps(5):
      rows.append([sclera(*stripe(look,r,s),j,.457) for r in steps(52)])
    fabric(c,'Sable '+k,rows,cell(WINE),inside=j<0)
    # Two staggered points above the outer edge and a short tail below.
    for index,(base,root,tip,dy) in enumerate([(.706,.835,35.7,-3.36),(.741,1.,40.31,-1.79)]):
      patch=[]
      for u in steps(10):
        line=[]
        p=mix(base,root,u)
        a,b=stripe(look,p,.56)
        _,target=stripe(look,root,.0)
        for q in steps(16):
          x=mix(a,tip-look.shut*2.31,q)
          t=mix(b,target+dy*(1.-.64*look.shut),q)+1.14*sin(pi*q)
          line.append(sclera(x,t,j,.483))
        patch.append(line)
      fabric(c,'Spur '+k+str(index),patch,cell(WINE),aim=(.0,.0,1.))
    folds=[]
    for u in steps(4):
      path=[]
      for v in steps(24):
        x,y=stripe(look,mix(.135,.76,v),.0)
        t=y-1.91-(.28+.13*look.cut)*4.*v*(1.-v)
        path.append(sclera(x,t+.47*u*sin(pi*v),j,.18))
      folds.append(path)
    fabric(c,'Crease '+k,folds,cell('#9D503B'),inside=j<0)

def lower(look):
  c=group('F','Quiet underlining')
  for k,j in BOTH:
    for label,first,last,deep,colour in [('Copper',.19,.905,.45,'#92432D'),
        ('Wine',.82,.994,.893,'#4D1A24')]:
      patch=[]
      for q in steps(3):
        line=[]
        for u in steps(39):
          r=mix(first,last,u)
          x,_,y=border(look,r)
          size=deep*sin(pi*u)**.44*(1.-.912*look.shut)
          line.append(sclera(x,y+size*(q-.233),j,.213))
        patch.append(line)
      fabric(c,label+' '+k,patch,cell(colour),inside=j<0)
    for i,r in enumerate([.73,.829]):
      x,_,y=border(look,r)
      lash=[]
      length=(1.77+.24*i)*(1.-.82*look.shut)
      for h in steps(6):
        lash.append([sclera(x+.53*length*h+.67*delta*(1.-h),y+length*h,j,.25)
                    for delta in (.0,1.)])
      fabric(c,'Tip '+str(i)+k,lash,cell('#531627'),inside=j<0)

ARCH=Rail((.0,9.74,83.29,.35),(.108,12.54,81.63,2.07),
          (.384,21.3,78.31,2.14),(.714,31.05,76.49,1.24),(1.,39.18,76.05,.036))


def brow(look):
  c=group('G','Violet brow')
  for k,j in BOTH:
    patch=[]
    for i in steps(6):
      line=[]
      for r in steps(34):
        x,t,w=ARCH(r)
        y=t+3.75*look.cut*(.85-r)-look.widen*(5.2-2.*r)
        y+=5.73*look.doubt*(r-.719)+1.58*look.worn
        y-=look.happy*(1.36+2.72*sin(pi*r))+.51*j*look.side*(1.-r)
        line.append(surface(j*x,y+(i-.5)*w,.51))
      patch.append(line)
    brow=fabric(c,'Point '+k,patch,[cell('#370F26'),cell('#84123F')],inside=j<0)
    for polygon in brow.data.polygons:
      polygon.material_index=int(0<polygon.index//34<5)
