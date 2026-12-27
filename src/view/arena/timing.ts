import * as THREE from 'three';
import { fittings, print } from '../rim-fixture';

export type Signal = 'go' | number;

function sign(dusk: boolean, finish: boolean) {
  const map = print(2048, 176, (pen) => {
    const dark = dusk ? '#331632' : '#0d2444',
      paper = '#fffae9',
      gold = dusk ? '#ffbd53' : '#ffde55';
    const team = dusk ? '#9b2546' : '#025184';
    const bg = pen.createLinearGradient(0, 0, 2048, 0);
    bg.addColorStop(0, team);
    bg.addColorStop(0.3, dark);
    bg.addColorStop(0.7, dark);
    bg.addColorStop(1, team);
    pen.fillStyle = bg;
    pen.fillRect(0, 0, 2048, 176);
    pen.fillStyle = paper;
    pen.font = 'italic 1000 164px Arial, sans-serif';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.fillText(finish ? 'FINISH' : 'START', 1040, 98, 706);
    for (const side of [-1, 1]) {
      pen.save();
      pen.translate(1024, 0);
      pen.scale(side, 1);
      pen.fillStyle = gold;
      for (let j = 0; j < 3; j++) {
        const x = 298 + 48 * j;
        pen.beginPath();
        pen.moveTo(x + 59, 22);
        pen.lineTo(x + 91, 22);
        pen.lineTo(x + 27, 156);
        pen.lineTo(x - 5, 156);
        pen.fill();
      }
      pen.fillRect(506, 42, 284, 4);
      pen.fillRect(486, 128, 304, 4);
      pen.fillStyle = paper;
      for (let j = 0; j < 4; j++)
        for (let k = 0; k < 5; k++)
          if ((j + k) % 2 === 0) pen.fillRect(804 + j * 55, k * 36, 55, 36);
      pen.restore();
    }
    pen.font = 'italic 1000 52px Arial, sans-serif';
    pen.fillText('STRIDE', 382, 89, 252);
    pen.fillText('STRIDE', 1666, 89, 252);
  });
  return new THREE.MeshBasicMaterial({ map });
}

export function timing(dusk: boolean) {
  const fit = fittings();
  const lamps = Array.from({ length: 3 }, () => new THREE.MeshBasicMaterial({ color: 0x263349 }));
  const ivory = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.83, 1.284, 0.501) });
  const shell = new THREE.MeshStandardMaterial({ color: 0x10182f, roughness: 0.38 });
  const glass = new THREE.SphereGeometry(0.371, 16, 10);
  const bezel = new THREE.CylinderGeometry(0.371 + 0.097, 0.371 + 0.086, 0.354, 16);
  const placard = new THREE.PlaneGeometry(17.518, 1.519);
  function mount(arch: THREE.Group, finish: boolean) {
    for (const side of [-1, 1]) {
      fit(arch, 9.65 * side, -0.697, 0, 2.034, 1.52, 3.164, 0x334968);
      fit(arch, 9.65 * side, -0.777, 0, 2.096, 0.138, 3.19, 0xecac44);
      fit(arch, 9.65 * side, -1.612, 0, 1.928, 0.55, 1.928, 0x9a938b, true);
      fit(arch, 9.65 * side, -9.725, 0, 1.684, 16.1, 1.684, 0x3e4c63, true);
    }
    const face = sign(dusk, finish);
    for (const dir of [-1, 1]) {
      const plane = new THREE.Mesh(placard, face);
      plane.rotation.y = dir < 0 ? Math.PI : 0;
      plane.position.set(0, 7.83, dir * 0.989);
      arch.add(plane);
      function pod(slot: number, x: number, y: number, front: number) {
        const base = new THREE.Mesh(bezel, shell);
        base.rotation.x = (dir * Math.PI) / 2;
        base.position.set(x, y, dir * front);
        const led = new THREE.Mesh(glass, finish ? ivory : lamps[slot]);
        led.scale.z = 0.431;
        led.position.set(x, y, dir * (front + 0.169));
        arch.add(base, led);
      }
      for (let i = 0; i < 3; i++) pod(i, (i - 1) * dir * 1.238, 6.346, 0.816);
    }
  }
  function update(signal: Signal) {
    lamps.forEach((m, i) => {
      if (signal === 'go') m.color.setRGB(0.141, 2.267, 1.02);
      else if (i < signal) m.color.setRGB(2.76, 0.127, 0.058);
      else m.color.setHex(0x263349);
    });
  }
  return { mount, update };
}
