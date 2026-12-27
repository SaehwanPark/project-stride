"""Follow the arc of the mouth with a shallow gum and bright lower crescent."""

from model import smooth


def articulation(role, u):
  arc = (1 - u * u) ** 0.62
  return {
    "teeth": (0, 0, 0.38 * arc * smooth(1, 0.52, abs(u))),
    "roof": (0.34, 0.19 * arc, 0),
    "tongue": (0.46 + 0.25 * u * u, 0.17 * arc, 0),
    "floor": (0.90, 0.08 * arc, 0),
  }[role]
