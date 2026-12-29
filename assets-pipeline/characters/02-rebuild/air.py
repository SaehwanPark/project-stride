"""Swept bob and fitted hem. Delayed return follows the breathing of the ribcage."""
from math import cos,pi,sin
from joints import SIDES
from track_tools.puppet import rx,ry,rz


def follow_hair(p,locks,keys):
  lift,roll,lateral,lag=keys
  head=p.rotation('Head')
  for label,a,b in locks:
    # Short forehead locks clear the eye plane. Pinned hair turns less than the free side.
    tip=p.bones[b].tail_local
    side=1 if tip.x>0 else -1
    firm=label.startswith(('Part.','Wedge','Fringe.','Fan.tucked'))
    swing=.07 if firm else (.16 if tip.y<-.028 else .68 if side>0 else 1.)
    if label in ('Flick.front','Long.front'):
      swing=.24
    t=max(0,min(1,(tip.y+.065)/.219))
    arch=lift*(.42+t*.58)
    root=head @ rx(arch*swing) @ ry((lateral+roll*side)*swing)
    p.set(a,root)
    p.set(b,root @ rx((.43*arch+lag)*swing) @ rz(lateral*swing*.74))


def fabric(p,lift,tilt):
  for side,s in SIDES.items():
    anchor=p.rotation('Pelvis')
    p.set('Hem'+side,anchor @ ry(-s*(.46*lift+tilt*s)) @ rx(.38*lift))
    p.set('Fold'+side,anchor @ rx(-.25*lift+tilt*s))
    p.set('Back'+side,anchor @ rx(.67*lift-.45*tilt*s) @ ry(-s*lift*.3))


def locks_of(rig):
  return [(b['lock'],b.name,b.name[:-1]+'B') for b in rig.data.bones if b.get('lock')]
