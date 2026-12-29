// This overlay exists before the bundle and stays above the canvas until
// the GPU has drawn the first real frame. Nothing here estimates time left.
const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

export function loadingScreen() {
  const root = document.getElementById('loader')!;
  root.dispatchEvent(new Event('load-started'));
  const app = document.getElementById('app')!;
  const label = document.getElementById('load-status')!;
  const track = root.querySelector<HTMLElement>('.load-track')!;
  const retry = root.querySelector('button')!;
  let failure = '게임 시작에 실패했습니다. 연결 상태를 확인한 뒤 다시 시도해 주세요.';

  // Inert covers pointer and focus. Shortcuts on window also need gating,
  // including a second Enter before the first grid frame is ready.
  window.addEventListener(
    'keydown',
    (event) => {
      if (root.hidden || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target === retry && !event.repeat && (event.key === 'Enter' || event.code === 'Space'))
        return;
      event.stopImmediatePropagation();
      if (event.code === 'Enter' || event.code === 'Space') event.preventDefault();
    },
    true,
  );

  function show(text: string, error: string) {
    if (!retry.hidden) return;
    failure = error;
    app.inert = true;
    app.setAttribute('aria-busy', 'true');
    root.hidden = false;
    track.removeAttribute('aria-valuenow');
    track.removeAttribute('aria-valuemax');
    label.textContent = text;
  }
  function loaded(count: number, total: number) {
    if (!retry.hidden) return;
    track.setAttribute('aria-valuemax', String(total));
    track.setAttribute('aria-valuenow', String(count));
    track.style.setProperty('--fraction', String(count / total));
    label.textContent = '선수와 장비 불러오는 중  ' + count + ' / ' + total;
  }
  function fail(error: unknown, detail = failure) {
    console.error('STRIDE preparation failed', error);
    const timeout = error instanceof DOMException && error.name === 'TimeoutError';
    root.dispatchEvent(new CustomEvent('load-failed', {
      detail: timeout ? '준비 시간이 초과됐습니다. 연결을 확인한 뒤 다시 시도해 주세요.' : detail,
    }));
  }
  return {
    get active() {
      return !root.hidden;
    },
    show,
    loaded,
    fail,
    async paint() {
      // Yield a paint before synchronous scene construction blocks the
      // main thread. The compositor can keep the CSS indicator moving.
      await frame();
      await frame();
    },
    async ready<T>(task: Promise<T>) {
      let timer: number | undefined;
      try {
        return await Promise.race([
          task,
          new Promise<never>((_, reject) => {
            timer = window.setTimeout(() =>
              reject(new DOMException('Preparation stalled', 'TimeoutError')), 45000);
          }),
        ]);
      } finally {
        clearTimeout(timer);
      }
    },
    async present(gl: WebGL2RenderingContext) {
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!fence) throw new Error('No WebGL frame fence');
      gl.flush();
      const timeout = AbortSignal.timeout(45000);
      try {
        for (;;) {
          await frame();
          const status = gl.clientWaitSync(fence, 0, 0);
          timeout.throwIfAborted();
          if (gl.isContextLost() || status === gl.WAIT_FAILED)
            throw new Error('Could not display the first frame');
          if (status !== gl.TIMEOUT_EXPIRED) break;
        }
      } finally {
        gl.deleteSync(fence);
      }
      if (!retry.hidden) return;
      root.hidden = true;
      app.inert = false;
      app.removeAttribute('aria-busy');
    },
  };
}
