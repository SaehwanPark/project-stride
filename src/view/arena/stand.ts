import * as THREE from 'three';
import { print, fittings } from '../rim-fixture';

// Architectural graphics are printed at the scale of two real banks of seats.
// Keeping them below the hands opens an uninterrupted view to the timing board.
function cloth(harbor: boolean, id: number) {
  const map = print(1280, 208, (pen) => {
    const team = harbor
      ? ['#a92840', '#11386c', '#522954', '#dc6742']
      : ['#125887', '#bd3534', '#156766', '#2c477e'];
    const gold = harbor ? '#ffba56' : '#ffd359';
    const base = team[id]!,
      ivory = '#fff3cf',
      ink = '#122341';
    const bg = pen.createLinearGradient(0, 0, 1280, 208);
    bg.addColorStop(0, ink);
    bg.addColorStop(0.32, base);
    bg.addColorStop(0.78, base);
    bg.addColorStop(1, ink);
    pen.fillStyle = bg;
    pen.fillRect(0, 0, 1280, 208);
    const polygon = (c: string, ...v: number[]) => {
      pen.fillStyle = c;
      pen.beginPath();
      pen.moveTo(v[0]!, v[1]!);
      for (let i = 2; i < v.length; i += 2) pen.lineTo(v[i]!, v[i + 1]!);
      pen.closePath();
      pen.fill();
    };
    for (let end = 0; end < 2; end++) {
      pen.save();
      if (end) {
        pen.translate(1280, 0);
        pen.scale(-1, 1);
      }
      polygon(base, 0, 0, 253, 0, 82, 89, 10, 67, 0, 157);
      polygon(gold, 0, 155, 168, 59, 295, 42, 149, 86, 0, 183);
      polygon(ivory, 0, 191, 116, 127, 205, 118, 103, 142, 0, 206);
      pen.fillStyle = ivory;
      pen.beginPath();
      pen.arc(59, 49, 33, 0, Math.PI * 2);
      pen.fill();
      pen.restore();
    }
    pen.fillStyle = ivory;
    pen.fillRect(0, 0, 1280, 10);
    pen.fillStyle = gold;
    pen.fillRect(0, 197, 1280, 11);
    if (id === 2) {
      // The three crests follow the shape of the sails on the home straight.
      for (let x = 284; x < 1100; x += 190) {
        polygon(gold, x - 47, 163, x - 14, 46, x + 70, 33, x + 4, 77, x + 50, 79);
        polygon(ivory, x - 81, 103, x - 4, 30, x - 40, 80, x - 34, 80, x - 62, 111);
      }
    } else {
      pen.fillStyle = ivory;
      pen.font = 'italic 900 139px system-ui';
      pen.textBaseline = 'middle';
      pen.textAlign = 'center';
      pen.fillText(
        id === 0
          ? 'STRIDE'
          : id === 1
            ? harbor
              ? 'SUNSET HARBOR'
              : 'COASTAL SHRINE'
            : 'GRAND PRIX',
        634,
        104,
        889,
      );
    }
    const folds = pen.createLinearGradient(0, 0, 0, 208);
    folds.addColorStop(0, '#000f34b5');
    folds.addColorStop(0.22, '#000f3400');
    folds.addColorStop(1, '#0a173236');
    pen.fillStyle = folds;
    pen.fillRect(0, 0, 1280, 208);
  });
  return new THREE.MeshBasicMaterial({ map });
}

export function grandstand(harbor: boolean) {
  const banners = [0, 1, 2, 3].map((i) => cloth(harbor, i));
  const tile = new THREE.PlaneGeometry(6.448, 1.042);
  const fit = fittings();
  let index = 0;
  return (stand: THREE.Group) => {
    fit(stand, 0, -0.263, 0, 14.68, 0.612, 6.98, 0x616775);
    fit(stand, 0, -0.607, 0, 14.41, 0.146, 6.73, 0x263953);
    fit(stand, 0, -0.31, 3.495, 14.55, 0.111, 0.087, 0xf2aa58);
    for (const x of [-5.605, 0, 5.605]) {
      fit(stand, x, -0.805, 0, 1.396, 0.55, 6.694, 0x364664);
      for (const side of [-1, 1]) {
        fit(stand, x, -7.211, side * 2.357, 1.147, 12.661, 1.147, 0x5b6473, true);
        fit(stand, x, -1.194, side * 2.357, 1.334, 0.42, 1.334, 0x9897a1, true);
      }
    }
    for (const side of [-1, 1]) {
      const face = new THREE.Mesh(tile, banners[(index + (side > 0 ? 1 : 0)) % 4]!);
      face.position.set(side * 3.759, 1.589, 3.231);
      stand.add(face);
    }
    index += 3;
  };
}
