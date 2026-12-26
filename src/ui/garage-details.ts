import type { ResolvedStats, SurfaceTable, SurfaceType } from '@shared/index';
import type { CompiledTrack } from '@sim/index';

const SURFACE_META: SurfaceTable<{ label: string; color: string }> = {
  asphalt: { label: '아스팔트', color: '#64748b' },
  dirt: { label: '더트', color: '#b45309' },
  turf: { label: '잔디', color: '#16a34a' },
  shallow_water: { label: '얕은 물', color: '#0284c7' },
  stairs: { label: '계단', color: '#d97706' },
};

const renderElevationSvg = (track: CompiledTrack): string => {
  const w = 360;
  const h = 108;
  const pad = 10;
  const ys = track.samples.map((s) => s.position.y);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys, minY + 1);

  const segments: string[] = [];
  const step = Math.max(1, Math.floor(track.samples.length / 72));
  for (let i = 0; i < track.samples.length - step; i += step) {
    const a = track.samples[i]!;
    const b = track.samples[Math.min(track.samples.length - 1, i + step)]!;
    const x1 = pad + a.t * (w - pad * 2);
    const y1 = h - pad - ((a.position.y - minY) / (maxY - minY)) * (h - pad * 2);
    const x2 = pad + b.t * (w - pad * 2);
    const y2 = h - pad - ((b.position.y - minY) / (maxY - minY)) * (h - pad * 2);
    const color = SURFACE_META[a.surface].color;
    segments.push(
      `<polygon points="${x1.toFixed(1)},${h - pad} ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${x2.toFixed(1)},${h - pad}" fill="${color}" fill-opacity="0.34" />`,
      `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${color}" stroke-width="2.6" stroke-linecap="round" />`,
    );
  }

  return `
    <svg viewBox="0 0 ${w} ${h}" class="elevation-svg" role="img" aria-label="코스 고저차 및 노면 프로필">
      ${segments.join('')}
      <text x="${pad}" y="12" fill="#94a3b8" font-size="9">최고 ${Math.round(maxY)}m</text>
      <text x="${w - pad}" y="${h - 2}" fill="#94a3b8" font-size="9" text-anchor="end">${Math.round(track.totalLength as number)}m</text>
    </svg>
  `;
};

const renderRadarSvg = (curr: ResolvedStats, prev: ResolvedStats | null): string => {
  const cx = 104;
  const cy = 96;
  const rMax = 66;
  const axes: { key: keyof ResolvedStats['radar']; label: string }[] = [
    { key: 'speed', label: '최고속' },
    { key: 'accel', label: '가속' },
    { key: 'corner', label: '코너링' },
    { key: 'stamina', label: '체력효율' },
    { key: 'terrain', label: '노면대응' },
  ];

  const pt = (i: number, val: number): string => {
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / axes.length;
    const rad = Math.max(0.12, Math.min(1, val)) * rMax;
    return `${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)}`;
  };

  const rings = [0.33, 0.66, 1]
    .map(
      (lvl) =>
        `<polygon points="${axes.map((_, i) => pt(i, lvl)).join(' ')}" fill="none" stroke="rgba(148,163,184,0.22)" stroke-width="1" />`,
    )
    .join('');

  const labels = axes
    .map((ax, i) => {
      const ang = -Math.PI / 2 + (i * Math.PI * 2) / axes.length;
      const lx = cx + Math.cos(ang) * (rMax + 20);
      const ly = cy + Math.sin(ang) * (rMax + 15) + 3;
      return `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" fill="#cbd5e1" font-size="10.5" font-weight="600">${ax.label}</text>`;
    })
    .join('');

  const prevPoly = prev
    ? `<polygon points="${axes.map((ax, i) => pt(i, prev.radar[ax.key] as number)).join(' ')}" fill="rgba(148,163,184,0.16)" stroke="rgba(148,163,184,0.65)" stroke-width="1.5" stroke-dasharray="3 2" />`
    : '';
  const currPoly = `<polygon points="${axes.map((ax, i) => pt(i, curr.radar[ax.key] as number)).join(' ')}" fill="rgba(6,182,212,0.3)" stroke="#22d3ee" stroke-width="2.2" />`;

  return `<svg viewBox="0 0 208 192" class="radar-svg" role="img" aria-label="튜닝 스탯 레이더 차트">${rings}${prevPoly}${currPoly}${labels}</svg>`;
};

export const courseDetails = (
  track: CompiledTrack,
  stats: ResolvedStats,
  previous: ResolvedStats | null,
) => {
  const surfaces = (Object.keys(SURFACE_META) as SurfaceType[])
    .map((key) => ({ ...SURFACE_META[key], value: Math.round(track.surfaceBreakdown[key] * 100) }))
    .filter(({ value }) => value > 0)
    .sort((a, b) => b.value - a.value);
  return `<div class="course-details">
      <p data-course-description></p>
      <b>누적 상승 ${Math.round(track.elevationGain)}m · 지름길 ${track.branchList.length}개</b>
      ${renderElevationSvg(track)}
      <div class="kit-legend">${surfaces.map((s) => `<span><i style="background:${s.color}"></i>${s.label} ${s.value}%</span>`).join('')}</div>
      ${renderRadarSvg(stats, previous)}
      <small>실선은 현재 능력, 점선은 직전 선택입니다.</small>
    </div>`;
};
