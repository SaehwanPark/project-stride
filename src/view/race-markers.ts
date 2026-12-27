import * as THREE from 'three';
import type { CompiledTrack } from '@sim/track-math';
import { MAIN_BRANCH_ID } from '@shared/branded';
import { sampleTrackAtNormalizedT } from '@sim/track-math';
import { fittings, print, sockets, stations, type Rails, type Side, type Fit } from './rim-fixture';
import { insignia, pennant } from './race-cloth';
import { FURNITURE_LAYER } from './static-shade';

const navy = 0x152f4e,
  gold = 0xf9b644,
  ice = 0xe2f5ec;

function marker(holder: THREE.Group, fit: Fit, metres: number, side: Side, template?: THREE.Group) {
  fit(holder, 0, 0.527, 0, 0.276, 0.95, 0.313, navy);
  fit(holder, side * 0.245, 0.2, 0, 0.789, 0.246, 0.693, navy);
  fit(holder, side * 0.284, 0.352, 0, 0.737, 0.076, 0.681, gold);
  fit(holder, side * 0.337, 0.533, 0, 0.629, 0.302, 0.62, navy, true);
  const pole = new THREE.Group();
  pole.position.set(side * 0.337, 0.477, 0);
  holder.add(pole);
  if (template) pole.add(template.clone(true));
  else fit(pole, 0, 2, 0, 0.24, 4.1, 0.24, 0xe13534, true);
  for (const h of [0.91, 2.36, 3.18]) {
    fit(pole, 0, h, 0, 0.311, 0.113, 0.311, navy, true);
    fit(pole, 0, h + 0.031, 0, 0.329, 0.038, 0.329, gold, true);
  }
  const rim = fit(pole, 0, 3.92, 0, 1.742, 0.315, 1.742, navy, true);
  rim.rotation.x = Math.PI / 2;
  const map = print(512, 512, (p) => {
    for (const [rad, color] of [
      [256, '#ec3e2a'],
      [235, '#ffe0a1'],
      [227, '#ffffff'],
    ] as const) {
      p.fillStyle = color;
      p.beginPath();
      p.arc(256, 256, rad, 0, Math.PI * 2);
      p.fill();
    }
    p.fillStyle = '#142741';
    p.textBaseline = 'middle';
    p.textAlign = 'center';
    p.font = '950 185px system-ui,sans-serif';
    p.fillText(String(metres), 256, 239, 389);
    p.fillStyle = '#b32527';
    p.font = '950 88px system-ui,sans-serif';
    p.fillText('m', 256, 355);
  });
  const material = new THREE.MeshBasicMaterial({ map });
  const geo = new THREE.CircleGeometry(0.832, 48);
  for (const k of [-1, 1]) {
    const badge = new THREE.Mesh(geo, material);
    badge.name = 'Metres';
    badge.position.set(0, 3.92, 0.164 * k);
    badge.rotation.y = k === 1 ? 0 : Math.PI;
    badge.layers.enable(FURNITURE_LAYER);
    pole.add(badge);
  }
}

export function raceMarkers(track: CompiledTrack, group: THREE.Group, rails: Rails) {
  const base = sockets(track, rails, group);
  const fit = fittings();
  const posts = stations(track);
  const dusk = track.biome === 'sunset_harbor';
  const fabrics = new Map<boolean, THREE.Material>();
  const motions: ((t: number) => void)[] = [];
  const heading = -0.478;
  // Use only the leeward rail. Leave room in front of and beyond
  // decision points for the pass and the shot from the opposite lane.
  for (let n = 0; n < 48; n++) {
    const t = (n + 0.068) / 48;
    if (t < 0.076 || t > 0.928) continue;
    if (dusk ? t > 0.221 && t < 0.439 : t > 0.769 && t < 0.907) continue;
    if (track.tunnels.some((h) => t > h.startT - 0.016 && t < h.endT + 0.021)) continue;
    if (track.branchList.some((b) => t > b.forkT - 0.023 && t < b.forkT + 0.061)) continue;
    const r = sampleTrackAtNormalizedT(track, MAIN_BRANCH_ID, t).right;
    const exposure = r.x * Math.cos(heading) - r.z * Math.sin(heading);
    if (Math.abs(exposure) < 0.523) continue;
    const side = exposure > 0 ? 1 : -1;
    if (posts.some((p) => p.side === side && Math.abs(p.t - t) * track.totalLength < 11)) continue;
    if (
      track.branchList.some((b) => b.side === side && t >= b.forkT - 0.039 && t <= b.mergeT + 0.022)
    )
      continue;
    const mast = base(t, side);
    if (!mast) continue;
    mast.name = 'Pennant';
    fit(mast, 0, 0.527, 0, 0.201, 0.923, 0.231, navy);
    fit(mast, 0, 0.222, 0, 0.332, 0.208, 0.331, navy);
    fit(mast, 0, 0.99, 0, 0.241, 0.12, 0.25, gold);
    fit(mast, 0, 2.88, 0, 0.126, 3.74, 0.126, ice, true);
    fit(mast, 0, 1.248, 0, 0.16, 0.451, 0.16, navy, true);
    for (const y of [1.38, 3.622, 4.66, 4.778]) fit(mast, 0, y, 0, 0.175, 0.107, 0.175, gold, true);
    fit(mast, 0, 4.857, 0, 0.126, 0.071, 0.126, navy, true);
    const dark = n % 3 === 2;
    if (!fabrics.has(dark)) fabrics.set(dark, insignia(dusk, dark));
    const phase =
      -0.07 * (mast.position.x * Math.cos(heading) - mast.position.z * Math.sin(heading));
    const azimuth = heading - mast.rotation.y + (side === 1 ? 0 : Math.PI);
    motions.push(pennant(mast, fabrics.get(dark)!, side, phase, azimuth));
  }
  return {
    wind: (t: number) => {
      for (const m of motions) m(t);
    },
    install: (template?: THREE.Group) => {
      for (const { metres, t, side } of posts) {
        const root = base(t, side);
        if (root) {
          root.name = 'Remaining ' + metres;
          marker(root, fit, metres, side, template);
        }
      }
    },
  };
}
