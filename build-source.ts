import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import type { Plugin } from 'vite';

const unknown = '식별 불가';

export function describeSource(status: string): string {
  const records = status.split('\0').filter(Boolean);
  const oid = records.find((s) => s.startsWith('# branch.oid '))?.slice(13);
  const head = records.find((s) => s.startsWith('# branch.head '))?.slice(14);
  if (!oid || !/^(?:[\da-f]{40}|[\da-f]{64})$/.test(oid) || !head) return unknown;
  const branch = head === '(detached)' ? '분리된 HEAD' : head;
  const dirty = records.some((s) => !s.startsWith('# '));
  return [oid.slice(0, 7), branch, ...(dirty ? ['로컬 변경 있음'] : [])].join(' · ');
}

export function readSource(root: string): string {
  try {
    // Name this checkout explicitly. A source archive may be inside a different repo.
    const status = execFileSync(
      'git',
      [
        '--no-optional-locks',
        '--git-dir=' + join(root, '.git'),
        '--work-tree=' + root,
        'status',
        '--porcelain=v2',
        '--branch',
        '--untracked-files=normal',
        '-z',
      ],
      { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 },
    );
    return describeSource(status);
  } catch {
    return unknown;
  }
}

// The stamp travels inside the JS that renders the menu. A preview server
// never supplies a newer HEAD to an older bundle or an already open tab.
export function buildSource(root: string): Plugin {
  const name = 'virtual:stride-source';
  const id = '\0' + name;
  let mode = '빌드';
  return {
    name: 'stride-source',
    configResolved(config) {
      if (config.command === 'serve') mode = '개발';
    },
    resolveId(source) {
      if (source === name) return id;
    },
    load(source) {
      if (source === id)
        return 'export default ' + JSON.stringify(mode + ' 소스 ' + readSource(root));
    },
    // A commit alone doesn't change application files. Resolve the source
    // again for a new dev page, without pushing updates to existing tabs.
    transformIndexHtml: {
      order: 'pre',
      handler(_html, { server }) {
        const graph = server?.moduleGraph;
        const stamp = graph?.getModuleById(id);
        if (stamp) graph?.invalidateModule(stamp);
      },
    },
  };
}
