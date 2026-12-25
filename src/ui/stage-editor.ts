import { asMeters, asRadians } from '@shared/branded';
import {
  ALL_SURFACES,
  parseStageDefinition,
  type StageDefinition,
  type SurfaceType,
} from '@shared/index';

export interface StageEditorCallbacks {
  readonly onApplyStage: (stage: StageDefinition) => void;
  readonly onClose: () => void;
}

export interface StageEditorHandle {
  readonly element: HTMLElement;
  setOpen(open: boolean): void;
  setStage(stage: StageDefinition): void;
  dispose(): void;
}

/**
 * Lightweight browser-based spline stage editor (dev mode only).
 * Separated visually from player-facing UI to avoid cognitive load during racing.
 */
export const createStageEditor = (
  parent: HTMLElement,
  initialStage: StageDefinition,
  callbacks: StageEditorCallbacks,
): StageEditorHandle => {
  let working: StageDefinition = structuredClone(initialStage);
  let selectedIdx = 0;

  const panel = document.createElement('aside');
  panel.className = 'stage-editor hidden';
  parent.appendChild(panel);

  const render = (message?: string, isError = false): void => {
    const pt = working.points[selectedIdx] ?? working.points[0]!;
    const surfaceOptions = ALL_SURFACES.map(
      (s) => `<option value="${s}">${s}</option>`,
    ).join('');

    panel.innerHTML = `
      <div class="editor-header">
        <div>
          <div class="editor-badge">DEV SPLINE EDITOR</div>
          <h3>${working.nameKo}</h3>
        </div>
        <button type="button" class="btn-icon" data-act="close" title="닫기">✕</button>
      </div>
      <div class="editor-section">
        <label class="editor-label">제어점 선택 (${selectedIdx + 1} / ${working.points.length})</label>
        <input type="range" min="0" max="${working.points.length - 1}" value="${selectedIdx}" data-act="select-pt" />
        <div class="editor-grid">
          <label>고도 Y (m)
            <input type="number" step="1" value="${(pt.position.y).toFixed(1)}" data-act="pt-y" />
          </label>
          <label>도로 폭 (m)
            <input type="number" step="0.5" min="4" max="26" value="${(pt.width as number).toFixed(1)}" data-act="pt-w" />
          </label>
          <label>뱅크각 (rad)
            <input type="number" step="0.02" min="-0.5" max="0.5" value="${(pt.bank as number).toFixed(2)}" data-act="pt-b" />
          </label>
          <label>X / Z
            <input type="text" readonly value="${pt.position.x.toFixed(0)}, ${pt.position.z.toFixed(0)}" />
          </label>
        </div>
      </div>
      <div class="editor-section">
        <label class="editor-label">노면 구간 (${working.surfaces.length})</label>
        <div class="editor-surface-list">
          ${working.surfaces
            .map(
              (seg, idx) => `
            <div class="editor-surface-row">
              <span>${Math.round(seg.startT * 100)}–${Math.round(seg.endT * 100)}%</span>
              <select data-act="surf-${idx}" data-idx="${idx}">${surfaceOptions}</select>
            </div>`,
            )
            .join('')}
        </div>
      </div>
      <div class="editor-actions">
        <button type="button" class="btn-primary" data-act="apply">즉시 주행 테스트</button>
        <button type="button" class="btn-secondary" data-act="export">JSON 복사</button>
      </div>
      ${message ? `<div class="editor-msg ${isError ? 'err' : 'ok'}">${message}</div>` : ''}
    `;

    // Sync select values after innerHTML
    working.surfaces.forEach((seg, idx) => {
      const sel = panel.querySelector(`select[data-act="surf-${idx}"]`) as HTMLSelectElement | null;
      if (sel) sel.value = seg.surface;
    });

    panel.querySelector('[data-act="close"]')?.addEventListener('click', () => {
      callbacks.onClose();
    });

    panel.querySelector('[data-act="select-pt"]')?.addEventListener('input', (e) => {
      selectedIdx = Number((e.target as HTMLInputElement).value);
      render();
    });

    const updatePoint = (patch: { y?: number; width?: number; bank?: number }): void => {
      const nextPoints = working.points.map((p, idx) => {
        if (idx !== selectedIdx) return p;
        return {
          position: {
            x: p.position.x,
            y: patch.y ?? p.position.y,
            z: p.position.z,
          },
          width: asMeters(patch.width ?? (p.width as number)),
          bank: asRadians(patch.bank ?? (p.bank as number)),
        };
      });
      working = { ...working, points: nextPoints };
    };

    panel.querySelector('[data-act="pt-y"]')?.addEventListener('change', (e) => {
      updatePoint({ y: Number((e.target as HTMLInputElement).value) });
    });
    panel.querySelector('[data-act="pt-w"]')?.addEventListener('change', (e) => {
      updatePoint({ width: Number((e.target as HTMLInputElement).value) });
    });
    panel.querySelector('[data-act="pt-b"]')?.addEventListener('change', (e) => {
      updatePoint({ bank: Number((e.target as HTMLInputElement).value) });
    });

    working.surfaces.forEach((_seg, idx) => {
      panel.querySelector(`select[data-act="surf-${idx}"]`)?.addEventListener('change', (e) => {
        const nextSurf = (e.target as HTMLSelectElement).value as SurfaceType;
        working = {
          ...working,
          surfaces: working.surfaces.map((s, i) =>
            i === idx ? { ...s, surface: nextSurf } : s,
          ),
        };
      });
    });

    panel.querySelector('[data-act="apply"]')?.addEventListener('click', () => {
      const validated = parseStageDefinition(working);
      if (!validated.ok) {
        render(`검증 오류: ${validated.error.field} — ${validated.error.message}`, true);
        return;
      }
      callbacks.onApplyStage(validated.value);
      render('트랙 리빌드 및 주행 시작 완료!');
    });

    panel.querySelector('[data-act="export"]')?.addEventListener('click', () => {
      const json = JSON.stringify(working, null, 2);
      void navigator.clipboard?.writeText(json);
      render('스테이지 JSON을 클립보드에 복사했습니다.');
    });
  };

  render();

  return {
    element: panel,
    setOpen(open) {
      panel.classList.toggle('hidden', !open);
    },
    setStage(stage) {
      working = structuredClone(stage);
      selectedIdx = 0;
      render();
    },
    dispose() {
      panel.remove();
    },
  };
};
