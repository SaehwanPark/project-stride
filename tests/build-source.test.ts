import { join } from 'node:path';
import { expect, it } from 'vitest';
import { describeSource, readSource } from '../build-source';

it('distinguishes a named branch, detached HEAD and local work in one Git snapshot', () => {
  const snapshot = (head: string) =>
    '# branch.oid ' + 'a1b2c3d4'.repeat(5) + '\0# branch.head ' + head + '\0';
  expect(describeSource(snapshot('main') + '# branch.ab +0 -2\0')).toBe('a1b2c3d · main');
  expect(describeSource(snapshot('(detached)'))).toBe('a1b2c3d · 분리된 HEAD');
  for (const change of ['1 M. staged', '1 .M edited', '? new file']) {
    expect(describeSource(snapshot('codex/isol') + change + '\0')).toBe(
      'a1b2c3d · codex/isol · 로컬 변경 있음',
    );
  }
});

it('does not borrow the enclosing checkout or invent an unborn commit', () => {
  expect(readSource(join(process.cwd(), 'src'))).toBe('식별 불가');
  expect(describeSource('# branch.oid (initial)\0# branch.head main\0')).toBe('식별 불가');
});
