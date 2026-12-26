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
      const key = runners.map((r) => r.rank).join('/');
      if (order === key) return;
      order = key;
      const first = runners.findIndex((r) => r.rank === 1);
      const player = runners.find((r) => r.isPlayer);
      if (first === -1 || !player) return;
      const leader = runners[first]!;
      const color = '#' + leader.colorHex.toString(16).padStart(6, '0');
      ctx.fillStyle = '#03152c';
      ctx.fillRect(0, 0, 1024, 448);
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1024, 20);
      ctx.fillRect(28, 54, 30, 232);
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffdf50';
      ctx.font = '900 72px system-ui';
      ctx.fillText('LEAD', 282, 90);
      ctx.fillStyle = '#b8f5ff';
      ctx.fillText('YOU', 760, 90);
      ctx.fillStyle = '#fff';
      ctx.font = 'italic 900 180px system-ui';
      ctx.fillText(String(first + 1).padStart(2, '0'), 269, 210);
      ctx.fillText('P' + player.rank, 747, 210);
      const width = 1024 / runners.length;
      ctx.font = '900 68px system-ui';
      runners.forEach((runner, i) => {
        const x = width * (runner.rank - 1);
        ctx.fillStyle = '#' + runner.colorHex.toString(16).padStart(6, '0');
        ctx.fillRect(x + 3, 323, width - 6, 125);
        ctx.fillStyle = '#061326';
        ctx.fillText(String(i + 1).padStart(2, '0'), x + width / 2, 385, width - 12);
      });
      texture.needsUpdate = true;
    },
  };
};
