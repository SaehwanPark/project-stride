import { expect, it } from 'vitest';
import { verdict } from '@ui/verdict';

it('separates placement from the first finish, PB, equality, slower time and retirement', () => {
  const result = (playerRank: number, playerTimeSec: number | null, previousBestSec: number | null) =>
    verdict({ playerRank, playerTimeSec, previousBestSec, standings: [] });
  expect(result(8, 70, null).kind).toBe('first');
  expect(result(2, 65, 70)).toMatchObject({ kind: 'best', record: '01:05.00', place: '2위 완주' });
  expect(result(1, 65, 65).kind).toBe('equal');
  expect(result(1, 70, 65).kind).toBe('slower');
  expect(result(1, null, 65)).toMatchObject({ kind: 'dnf', place: '미완주' });
});
