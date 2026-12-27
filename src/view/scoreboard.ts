import * as THREE from 'three';
import type { WorldSnapshot } from '@shared/index';

/** A single LED texture for every board. The immutable grid order is the bib number. */
export const createScoreboard = () => {
  const panel = document.createElement('canvas');
  panel.width = 1024;
  panel.height = 448;
  const ctx = panel.getContext('2d')!;
  const texture = new THREE.CanvasTexture(panel);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  let order = '';
  return {
    texture,
    update(race: WorldSnapshot) {
      const { runners } = race;
      // Initial ranks describe the seed order. No one leads until the first racing tick.
      const grid = race.tick === 0;
      const key = grid ? 'grid' : runners.map((r) => r.rank).join('/');
      if (order === key) return;
      order = key;
      const first = runners.findIndex((r) => r.rank === 1);
      const player = runners.find((r) => r.isPlayer);
      if ((!grid && first === -1) || !player) return;
      const number = (i: number) => String(i + 1).padStart(2, '0');
      const paint = (id: number) => '#' + id.toString(16).padStart(6, '0');
      const paper = '#fffaee',
        lemon = '#ffdc6a',
        ice = '#92efff',
        deep = '#041932';
      function box(c: string, x: number, y: number, w: number, h: number) {
        ctx.fillStyle = c;
        ctx.fillRect(x, y, w, h);
      }
      function text(c: string, label: string, x: number, y: number, h: number, width: number) {
        ctx.fillStyle = c;
        ctx.font = 'italic 1000 ' + h + 'px system-ui,sans-serif';
        ctx.fillText(label, x, y, width);
      }
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      box(deep, 0, 0, 1024, 448);
      if (grid) {
        box(lemon, 0, 0, 1024, 21);
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 4; j++) {
            if ((i + j) % 2 === 0) box(ice, 57 + 47 * i, 66 + 47 * j, 48, 48);
          }
        text(paper, '출발 대기', 629, 161, 158, 661);
      } else {
        box('#124160', 524, 0, 500, 304);
        box(lemon, 0, 0, 496, 76);
        box(ice, 524, 0, 500, 76);
        text(deep, '선두 번호', 246, 38, 61, 406);
        text(deep, '내 순위', 771, 38, 61, 370);
        text(paper, number(first), 230, 189, 224, 362);
        text(paper, player.rank + '위', 747, 187, 201, 376);
      }
      const width = 1024 / runners.length;
      runners.forEach((r, i) => {
        const x = (grid ? i : r.rank - 1) * width;
        const tint = paint(r.colorHex);
        box(tint, x + 4, 314, width - 8, 134);
        const light = [0x3162e7, 0x818cf8].includes(r.colorHex);
        text(light ? paper : deep, number(i), x + width / 2 - 3, 379, 74, width - 12);
        if (r.isPlayer) box(paper, x + 4, 429, width - 8, 18);
      });
      texture.needsUpdate = true;
    },
  };
};
