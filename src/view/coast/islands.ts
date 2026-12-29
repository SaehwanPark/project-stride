import type { RaceMetric } from '@sim/course-scale';
import { islandShade } from './island-shade';
import type { Group } from 'three';
import { createViewRng } from '../toon-utils';
import { coastModels } from './coast-models';
import { paintedFaces } from './painted-faces';
import { grove } from './grove';
import { pagoda, lighthouse } from './landmark';
import { lodge } from './lodging';
import { gradeIsland, type Site } from './island-heights';
import { haze } from './haze';

const sites = (metre: boolean): Site[] => [
  [-143, -323, 77, 84, 45, 11],
  [-179, -211, 91, 71, 57, 20],
  [-151, -88, 104, 59, 25, 24],
  [-172, 71, 103, 81, 46, 27],
  [138, 219, 112, 91, 38, 28],
  [254, 191, 82, 79, 24, 4],
  [364, -39, 73, 66, 24, 23, 'pagoda'],
  [478, -103, 85, 66, 42, 13],
  [391, -216, 106, 101, 36, 25],
  [356, -321, 53, 49, 27, 7, 'lighthouse'],
  // Leave the cliff merge outside the village. The inner island must
  // also fit inside the narrower loop through both shrine approaches.
  metre ? [225, -205, 52, 62, 29, 11] : [154, -186, 57, 73, 29, 11],
  metre ? [60, -93, 33, 41, 14, 6] : [89, -96, 54, 48, 14, 6],
  [281, -526, 71, 63, 42, 24],
  [158, -572, 69, 62, 34, 9],
  [463, -402, 62, 64, 27, 14],
  [-39, -558, 76, 72, 32, 15],
  [18, -511, 27, 29, 17, 1],
  [167, -303, 22, 16, 9, 0],
  [168, 392, 173, 83, 66, 14],
  [-301, -185, 137, 125, 99, 26],
];
export const buildIslands = (group: Group, metric: RaceMetric) => {
  const art = coastModels();
  const sheet = paintedFaces(),
    groundPaint = paintedFaces();
  const shade = islandShade();
  const groveTrees = grove();
  const random = createViewRng(3986);
  haze(sheet);
  const island = (site: Site) => {
    const [cx, cz, w, d, , , icon] = site;
    const { lots, phase, ground } = gradeIsland(groundPaint, site, random);
    const scatter = createViewRng(1533 + Math.abs(cx * cz));
    for (let q = 0; q < Math.floor(w * d * 0.148); q++) {
      const a = scatter() * Math.PI * 2;
      const r = 0.608 + scatter() * 0.453;
      const u = r * Math.cos(a),
        v = r * Math.sin(a);
      const y = ground(u, v);
      if (
        y < -0.694 ||
        y > 9.21 ||
        lots.some((l) => Math.hypot(u * w - l.x, v * d - l.z) < l.w * 1.66 + 1.3)
      )
        continue;
      const c = scatter();
      const pine = c > 0.864;
      const height = pine ? 1.87 + scatter() * 4.75 : 1.21 + c * 1.61;
      const width = pine ? height * 0.74 : height * 2.23;
      shade.under(cx + w * u, cz + d * v, height, width);
      groveTrees.plant(
        [cx + w * u, y - 0.637, cz + d * v],
        height,
        width,
        y < 0.63 ? 0xf9df85 : 0xffefa4,
        a * 9.67,
        pine,
      );
    }
    const dome = ground(0, 0);
    if (icon === 'lighthouse') lighthouse(sheet, art, cx, dome, cz);
    if (icon === 'pagoda') pagoda(sheet, art, cx, dome, cz);
    for (const lot of lots) {
      lodge(sheet, art, cx, cz, lot);
      // Orchard edges follow the pitched lots while the street front stays clear.
      const side = Math.sin(lot.x + lot.z * 8) < 0 ? -1 : 1;
      const cluster = (u: number, v: number, height: number, cedar: boolean) => {
        const x = lot.x + u * Math.cos(lot.a) + v * Math.sin(lot.a);
        const z = lot.z - u * Math.sin(lot.a) + v * Math.cos(lot.a);
        const y = ground(x / w, z / d);
        if (y < -0.44) return;
        const width = height * (cedar ? 0.53 : 1.273);
        shade.under(cx + x, cz + z, height, width);
        groveTrees.plant(
          [cx + x, y - 0.484, cz + z],
          height,
          width,
          cedar ? 0xe6ffda : 0xffe292,
          z,
          cedar,
        );
      };
      const gap = side * (lot.w * 1.61 + 0.875);
      cluster(gap, -0.68 * lot.w, 4.32 + lot.w * 0.703, true);
      cluster(gap, 0.61 * lot.w, lot.w * 1.032, false);
      cluster(-gap, 0.789 * lot.w, lot.w * 0.766, false);
      cluster(-gap * 0.579, 1.586 * lot.w, lot.w * 0.604, false);
    }
    for (let i = 0; i < Math.floor(w * d * 0.059); i++) {
      const a = i * 2.39996;
      const r = 0.04 + Math.sqrt(random()) * 0.868;
      if (icon && r < 0.31) continue;
      const u = r * Math.cos(a),
        v = r * Math.sin(a);
      const x = cx + w * u,
        z = cz + d * v,
        y = ground(u, v);
      if (y < 0.415 || lots.some((l) => Math.hypot(x - cx - l.x, z - cz - l.z) < l.w * 1.67 + 1.91))
        continue;
      const fir = 0.61 * Math.sin(a * 5 + phase) + r < 0.78;
      const size = 3.19 + random() * (fir ? 8.57 : 6.24);
      const width = size * (fir ? 0.47 : 0.917);
      shade.under(x, z, size, width);
      groveTrees.plant(
        [x, y - 0.638, z],
        size,
        width,
        random() > 0.46 ? 0xffffff : 0xbaddbc,
        a,
        fir,
      );
    }
  };
  sites(metric.kind === 'metre').forEach(island);
  shade.install(group, groundPaint);
  sheet.install(group);
  groveTrees.install(group);
  art.install(group);
};
