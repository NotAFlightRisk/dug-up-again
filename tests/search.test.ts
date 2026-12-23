import { expect, test, vi } from 'vitest';
import { before, find, normalise } from '../src/lib/search.ts';

const FILES: Record<string, unknown> = {
  'search/index': {
    councils: ['Hackney', 'Kent'],
    starts: ['fonthill road', 'high street margate']
  },
  'search/0': [
    [1, 'Fonthill Road', '', 0, 20],
    [2, 'High Street', 'Deal', 1, 90]
  ],
  'search/1': [
    [3, 'High Street', 'Margate', 1, 40],
    [4, 'High Street North', 'Margate', 1, 300],
    [5, "Queen's Drive", '', 0, 12]
  ],
  'postcode/N4': {
    streets: [
      [1, 'Fonthill Road', '', 20],
      [5, "Queen's Drive", '', 12]
    ],
    near: { '2HH': [1, 0], '9ZZ': [0] },
    far: ['9ZZ']
  }
};

vi.stubGlobal('fetch', async (path: string) => {
  const file = FILES[path.slice('/data/'.length, -'.json'.length)];
  return Response.json(file ?? null, { status: file ? 200 : 404 });
});

const names = async (query: string) =>
  (await find(query)).hits.map(({ name, place }) => `${name} ${place}`.trim());

test('punctuation and accents are squashed like the pipeline does', () => {
  expect(normalise("  Queen's  Drive (North)")).toBe('queens drive north');
  expect(normalise('Café Row')).toBe('cafe row');
});

test('before counts the files that start earlier', () => {
  expect(['a', 'c', 'e'].map((name) => before(['b', 'd'], name))).toEqual([0, 1, 2]);
});

test('an exact name comes before a busier street that only starts with it', async () => {
  expect(await names('high street')).toEqual([
    'High Street Deal',
    'High Street Margate',
    'High Street North Margate'
  ]);
});

test('a town or a council narrows it down', async () => {
  expect(await names('High Street, Margate')).toEqual(['High Street Margate']);
  expect(await names('high street kent')).toHaveLength(3);
  expect(await names('high street hackney')).toEqual([]);
});

test('postcodes work with or without the space, nearest street first', async () => {
  expect(await names('n4 2hh')).toEqual(["Queen's Drive", 'Fonthill Road']);
  expect(await names('N42HH')).toEqual(["Queen's Drive", 'Fonthill Road']);
  expect((await find('N4 9ZZ')).far).toBe(true);
});

test('says so when there is nothing to find', async () => {
  expect((await find('Nowhere Lane')).problem).toMatch(/No street/);
  expect((await find('ZE1 0AA')).problem).toMatch(/postcode/);
});
