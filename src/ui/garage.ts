import { asShoeId, asSkillId } from '@shared/branded';
import type {
  ResolvedStats,
  StyleTag,
  SurfaceTable,
  SurfaceType,
  TuningError,
  TuningLoadout,
} from '@shared/index';
import {
  resolveTuning,
  SHOE_CATALOG,
  SKILL_BUDGET_MAX,
  SKILL_CATALOG,
  STYLE_CATALOG,
  type CompiledTrack,
} from '@sim/index';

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

const formatTuningError = (error: TuningError): string => {
  switch (error.tag) {
    case 'skill_budget_exceeded':
      return `스킬 코스트 초과 (${error.used}/${error.max} pt). 다른 스킬을 ${error.used - error.max} pt 이상 해제하세요.`;
    case 'duplicate_skill':
      return `중복 선택된 스킬(${error.skillId})이 있습니다.`;
    case 'unknown_shoe':
      return `존재하지 않는 러닝화입니다: ${error.shoeId}`;
    case 'unknown_skill':
      return `존재하지 않는 스킬입니다: ${error.skillId}`;
  }
};

export interface GarageCallbacks {
  readonly onStartRace: (loadout: TuningLoadout) => void;
  readonly onLoadoutChange: (loadout: TuningLoadout) => void;
  readonly onToggleEditor?: () => void;
  readonly onLoadCustomVrm?: (url: string) => void;
  readonly onLoadCustomMotion?: (url: string) => void;
}

export interface GarageOverlayHandle {
  readonly element: HTMLElement;
  setOpen(open: boolean): void;
  updateTrack(track: CompiledTrack, bestTimeSec: number | null): void;
  setLoadout(loadout: TuningLoadout): void;
  dispose(): void;
}

export const createGarageOverlay = (
  parent: HTMLElement,
  initialTrack: CompiledTrack,
  initialLoadout: TuningLoadout,
  bestTimeSec: number | null,
  callbacks: GarageCallbacks,
): GarageOverlayHandle => {
  let track = initialTrack;
  let bestSec = bestTimeSec;
  let loadout: TuningLoadout = {
    style: initialLoadout.style,
    shoeId: initialLoadout.shoeId,
    skillIds: [...initialLoadout.skillIds],
  };
  let prevStats: ResolvedStats | null = (() => {
    const res = resolveTuning(initialLoadout);
    return res.ok ? res.value : null;
  })();
  let lastValidStats: ResolvedStats = prevStats!;
  let currentError: TuningError | null = null;

  const root = document.createElement('section');
  root.className = 'garage-overlay';
  root.setAttribute('aria-label', '레이스 준비 및 튜닝 개러지');
  parent.appendChild(root);

  const deltaChip = (label: string, curr: number, prev: number, unit: string, precision = 1): string => {
    const d = curr - prev;
    if (Math.abs(d) < 0.01) return `<span class="delta-chip flat">${label} ${curr.toFixed(precision)}${unit}</span>`;
    const sign = d > 0 ? '+' : '';
    const cls = d > 0 ? 'up' : 'down';
    return `<span class="delta-chip ${cls}">${label} ${curr.toFixed(precision)}${unit} (${sign}${d.toFixed(precision)})</span>`;
  };

  const render = (): void => {
    const surfaceEntries = (Object.keys(SURFACE_META) as SurfaceType[])
      .map((s) => ({ surface: s, pct: Math.round(track.surfaceBreakdown[s] * 100) }))
      .filter((e) => e.pct > 0)
      .sort((a, b) => b.pct - a.pct);

    const styleCards = (['pitch', 'stride', 'balanced'] as StyleTag[])
      .map((tag) => {
        const s = STYLE_CATALOG[tag];
        const checked = loadout.style === tag;
        return `
          <label class="choice-card ${checked ? 'active' : ''}">
            <input type="radio" name="running-style" value="${tag}" ${checked ? 'checked' : ''} />
            <div class="choice-title">${s.nameKo}</div>
            <div class="choice-desc">${s.descriptionKo}</div>
          </label>
        `;
      })
      .join('');

    const shoeCards = SHOE_CATALOG.map((shoe) => {
      const checked = loadout.shoeId === shoe.id;
      const topSurf = (Object.entries(shoe.surfaceGrip) as [SurfaceType, number][])
        .sort((a, b) => b[1] - a[1])[0]!;
      return `
        <label class="choice-card compact ${checked ? 'active' : ''}">
          <input type="radio" name="shoe-id" value="${shoe.id}" ${checked ? 'checked' : ''} />
          <div class="choice-row">
            <span class="choice-title">${shoe.nameKo}</span>
            <span class="tag-pill">${SURFACE_META[topSurf[0]].label} +</span>
          </div>
          <div class="choice-desc">${shoe.descriptionKo}</div>
        </label>
      `;
    }).join('');

    const usedCost = loadout.skillIds.reduce((sum, id) => {
      const spec = SKILL_CATALOG.find((s) => s.id === id);
      return sum + (spec?.cost ?? 0);
    }, 0);

    const skillCards = SKILL_CATALOG.map((skill) => {
      const checked = loadout.skillIds.includes(skill.id);
      return `
        <label class="skill-chip ${checked ? 'active' : ''}">
          <input type="checkbox" data-skill="${skill.id}" ${checked ? 'checked' : ''} />
          <div class="skill-head">
            <span>${skill.nameKo}</span>
            <span class="skill-cost">${skill.cost}pt</span>
          </div>
          <div class="skill-desc">${skill.descriptionKo}</div>
        </label>
      `;
    }).join('');

    const bestLabel =
      bestSec !== null ? `${bestSec.toFixed(2)}s (내 고스트)` : '기록 없음';

    root.innerHTML = `
      <div class="garage-shell">
        <header class="garage-header">
          <div>
            <div class="brand-kicker">PROJECT STRIDE · HYPER-SPEED FOOT RACING</div>
            <h1>${track.nameKo}</h1>
          </div>
          <div class="header-right">
            <span class="ghost-badge">PB: ${bestLabel}</span>
            ${callbacks.onLoadCustomVrm ? '<label class="btn-secondary small file-pill">VRM 교체<input type="file" accept=".vrm,.glb" data-act="upload-vrm" hidden /></label>' : ''}
            ${callbacks.onLoadCustomMotion ? '<label class="btn-secondary small file-pill">모션 교체<input type="file" accept=".glb,.gltf" data-act="upload-motion" hidden /></label>' : ''}
            ${callbacks.onToggleEditor ? '<button type="button" class="btn-secondary small" data-act="editor">코스 에디터</button>' : ''}
          </div>
        </header>

        <div class="garage-grid">
          <div class="garage-col stage-col">
            <div class="panel-card">
              <div class="panel-title">스테이지 분석</div>
              <p class="stage-desc">${track.descriptionKo}</p>
              ${renderElevationSvg(track)}
              <div class="stat-row">
                <div><strong>${Math.round(track.totalLength as number)}m</strong><span>총 거리</span></div>
                <div><strong>+${Math.round(track.elevationGain as number)}m</strong><span>누적 상승</span></div>
                <div><strong>${track.branchList.length}개</strong><span>지름길</span></div>
                <div><strong>7명</strong><span>라이벌</span></div>
              </div>
              <div class="surface-bar" aria-label="노면 구성 비율">
                ${surfaceEntries
                  .map(
                    (e) =>
                      `<span style="width:${e.pct}%; background:${SURFACE_META[e.surface].color}" title="${SURFACE_META[e.surface].label} ${e.pct}%"></span>`,
                  )
                  .join('')}
              </div>
              <div class="surface-legend">
                ${surfaceEntries
                  .map(
                    (e) =>
                      `<span><i style="background:${SURFACE_META[e.surface].color}"></i>${SURFACE_META[e.surface].label} ${e.pct}%</span>`,
                  )
                  .join('')}
              </div>
            </div>

            <div class="panel-card">
              <div class="panel-title">예상 스탯 변화 (Δ)</div>
              <div class="radar-wrap">
                ${renderRadarSvg(lastValidStats, prevStats)}
                <div class="delta-list">
                  ${deltaChip('최고속', lastValidStats.baseTopSpeed as number, (prevStats ?? lastValidStats).baseTopSpeed as number, 'm/s')}
                  ${deltaChip('가속력', lastValidStats.accel, (prevStats ?? lastValidStats).accel, '', 2)}
                  ${deltaChip('코너링', lastValidStats.cornerGrip, (prevStats ?? lastValidStats).cornerGrip, '', 2)}
                  ${deltaChip('체력효율', lastValidStats.staminaEfficiency * 100, (prevStats ?? lastValidStats).staminaEfficiency * 100, '%', 0)}
                </div>
              </div>
            </div>
          </div>

          <div class="garage-col tuning-col">
            <div class="panel-card">
              <div class="panel-title">주법 (기어비 역할)</div>
              <div class="style-grid">${styleCards}</div>
            </div>

            <div class="panel-card">
              <div class="panel-title">러닝화 · 스파이크 (타이어 역할)</div>
              <div class="shoe-grid">${shoeCards}</div>
            </div>

            <div class="panel-card">
              <div class="panel-title">조건부 스킬 <span class="budget-pill ${usedCost > SKILL_BUDGET_MAX ? 'over' : ''}">${usedCost} / ${SKILL_BUDGET_MAX} pt</span></div>
              <div class="skill-grid">${skillCards}</div>
              ${currentError ? `<div class="tuning-error" role="alert">${formatTuningError(currentError)}</div>` : ''}
            </div>
          </div>
        </div>

        <footer class="garage-footer">
          <div class="controls-strip">
            <span><kbd>A</kbd><kbd>D</kbd> 관성 조향</span>
            <span><kbd>W</kbd><kbd>S</kbd> 페이스 조절</span>
            <span><kbd>좌클릭</kbd>/<kbd>Space</kbd> 스퍼트 · 존</span>
            <span><kbd>우클릭</kbd>/<kbd>Shift</kbd> 코너 린 · 슬립스트림</span>
          </div>
          <button type="button" class="btn-launch" data-act="start" ${currentError ? 'disabled' : ''}>레이스 출발</button>
        </footer>
      </div>
    `;

    const applyNextLoadout = (next: TuningLoadout): void => {
      const res = resolveTuning(next);
      loadout = next;
      if (res.ok) {
        prevStats = lastValidStats;
        lastValidStats = res.value;
        currentError = null;
        callbacks.onLoadoutChange(next);
      } else {
        currentError = res.error;
      }
      render();
    };

    root.querySelectorAll('input[name="running-style"]').forEach((el) => {
      el.addEventListener('change', (e) => {
        const style = (e.target as HTMLInputElement).value as StyleTag;
        applyNextLoadout({ ...loadout, style });
      });
    });

    root.querySelectorAll('input[name="shoe-id"]').forEach((el) => {
      el.addEventListener('change', (e) => {
        const shoeId = asShoeId((e.target as HTMLInputElement).value);
        applyNextLoadout({ ...loadout, shoeId });
      });
    });

    root.querySelectorAll('input[data-skill]').forEach((el) => {
      el.addEventListener('change', (e) => {
        const input = e.target as HTMLInputElement;
        const skillId = asSkillId(input.dataset.skill ?? '');
        const nextSkills = input.checked
          ? [...loadout.skillIds, skillId]
          : loadout.skillIds.filter((id) => id !== skillId);
        applyNextLoadout({ ...loadout, skillIds: nextSkills });
      });
    });

    root.querySelector('[data-act="start"]')?.addEventListener('click', () => {
      if (!currentError) {
        callbacks.onStartRace(loadout);
      }
    });

    root.querySelector('[data-act="editor"]')?.addEventListener('click', () => {
      callbacks.onToggleEditor?.();
    });

    root.querySelector('[data-act="upload-vrm"]')?.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file || !callbacks.onLoadCustomVrm) return;
      const url = URL.createObjectURL(file);
      callbacks.onLoadCustomVrm(url);
    });

    root.querySelector('[data-act="upload-motion"]')?.addEventListener('change', (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file || !callbacks.onLoadCustomMotion) return;
      const url = URL.createObjectURL(file);
      callbacks.onLoadCustomMotion(url);
    });
  };

  render();

  return {
    element: root,
    setOpen(open) {
      root.classList.toggle('hidden', !open);
    },
    updateTrack(nextTrack, nextBestSec) {
      track = nextTrack;
      bestSec = nextBestSec;
      render();
    },
    setLoadout(nextLoadout) {
      const res = resolveTuning(nextLoadout);
      loadout = {
        style: nextLoadout.style,
        shoeId: nextLoadout.shoeId,
        skillIds: [...nextLoadout.skillIds],
      };
      if (res.ok) {
        lastValidStats = res.value;
        currentError = null;
      }
      render();
    },
    dispose() {
      root.remove();
    },
  };
};
