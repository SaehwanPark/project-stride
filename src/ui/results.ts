import type { RaceSummary, RivalStrategy } from '@shared/index';

const STRATEGY_KO: Record<RivalStrategy, string> = {
  front_runner: '도주',
  pace_chaser: '선행',
  late_surger: '선입',
  end_closer: '추입',
};

export interface ResultsCallbacks {
  readonly onWatchReplay: () => void;
  readonly onBackToGarage: () => void;
  readonly onRetry: () => void;
}

export interface ResultsHandle {
  readonly element: HTMLElement;
  show(summary: RaceSummary): void;
  hide(): void;
  dispose(): void;
}

export const createResultsOverlay = (
  parent: HTMLElement,
  callbacks: ResultsCallbacks,
): ResultsHandle => {
  const root = document.createElement('section');
  root.className = 'results-overlay hidden';
  root.setAttribute('aria-label', '레이스 완주 결과');
  parent.appendChild(root);

  return {
    element: root,
    show(summary) {
      const timeStr =
        summary.playerTimeSec !== null ? `${summary.playerTimeSec.toFixed(2)}s` : '완주';
      const pbBadge = summary.isNewBest
        ? '<span class="pb-badge new">NEW RECORD</span>'
        : summary.previousBestSec !== null && summary.playerTimeSec !== null
          ? `<span class="pb-badge">PB ${summary.previousBestSec.toFixed(2)}s</span>`
          : '';

      const rows = summary.standings
        .slice(0, 8)
        .map((entry) => {
          const t =
            entry.finishTimeSec !== null
              ? `${entry.finishTimeSec.toFixed(2)}s`
              : `${Math.round((entry.progress01 as number) * 100)}%`;
          return `
            <tr class="${entry.isPlayer ? 'is-player' : ''}">
              <td>${entry.rank}</td>
              <td><span class="dot" style="background:#${entry.colorHex.toString(16).padStart(6, '0')}"></span>${entry.name}</td>
              <td><span class="strat-pill">${STRATEGY_KO[entry.strategy]}</span></td>
              <td class="num">${t}</td>
            </tr>
          `;
        })
        .join('');

      root.innerHTML = `
        <div class="results-card">
          <div class="results-header">
            <div>
              <div class="brand-kicker">RACE FINISH</div>
              <h2>${summary.playerRank}위 완주! ${pbBadge}</h2>
            </div>
            <div class="results-time">${timeStr}</div>
          </div>

          <div class="summary-stats">
            <div><strong>${summary.overtakeCount}</strong><span>추월</span></div>
            <div><strong>${summary.zoneCount}</strong><span>ZONE 발동</span></div>
            <div><strong>${summary.shortcutCount}</strong><span>지름길 돌파</span></div>
            <div><strong>${summary.bonkCount}</strong><span>탈진</span></div>
          </div>

          <table class="standings-table">
            <thead>
              <tr><th>순위</th><th>러너</th><th>각질</th><th class="num">기록</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>

          <div class="results-actions">
            <button type="button" class="btn-launch" data-act="replay">하이라이트 리플레이 감상</button>
            <button type="button" class="btn-secondary" data-act="retry">즉시 재도전</button>
            <button type="button" class="btn-secondary" data-act="garage">개러지로</button>
          </div>
        </div>
      `;

      root.querySelector('[data-act="replay"]')?.addEventListener('click', callbacks.onWatchReplay);
      root.querySelector('[data-act="retry"]')?.addEventListener('click', callbacks.onRetry);
      root.querySelector('[data-act="garage"]')?.addEventListener('click', callbacks.onBackToGarage);
      root.classList.remove('hidden');
    },
    hide() {
      root.classList.add('hidden');
    },
    dispose() {
      root.remove();
    },
  };
};
