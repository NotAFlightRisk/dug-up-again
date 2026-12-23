import { Resvg } from '@resvg/resvg-js';
import { expect, test } from 'vitest';
import { card, WIDTH } from '../src/lib/street/card.ts';
import { headline, read } from '../src/lib/street/read.ts';
import type { RawStreet, RawWork } from '../src/lib/types.ts';

const work = (permit: string, name: string, more: Partial<Record<number, unknown>> = {}) =>
  Object.assign(
    [permit, name, 'thames-water', 'water', 'opening', 'minor', 'Utility asset works'],
    { 7: null, 8: null, 9: 10, 10: 12, 11: 10, 12: 12, 13: 3, 14: 0, 15: 0, 16: null, 17: null },
    { 18: null, 19: null, ...more }
  ) as unknown as RawWork;

const street = (works: RawWork[], openings: number): RawStreet => ({
  usrn: 1,
  name: 'Smith & Sons Lane',
  place: 'Hackney',
  slug: 'smith-and-sons-lane-hackney',
  council: ['Hackney', 'hackney'],
  metres: 202,
  line: null,
  openings,
  works,
  bans: null,
  sections: null
});

test('a work with two permits counts once, and the council goes last', () => {
  const { rows } = read(
    street(
      [
        work('C-01', 'Hackney', { 3: 'roads', 4: 'road' }),
        work('A-01', 'Thames Water'),
        work('A-02', 'Thames Water'),
        work('B-01', 'BT', { 3: 'telecoms', 16: 'A-02' })
      ],
      2
    )
  );
  expect(rows.map(({ name, openings }) => [name, openings])).toEqual([
    ['Thames Water', 1],
    ['BT', 1],
    ['Hackney', 0]
  ]);
  expect(rows[1].works[0].back?.permit).toBe('A-02');
});

test('the headline names whoever digs the most', () => {
  const works = [work('A-01', 'Thames Water'), work('B-01', 'Thames Water'), work('C-01', 'BT')];
  expect(headline(read(street(works, 3))).rest).toBe(
    'utility works on 202 m since July 2020, 2 of them Thames Water.'
  );
  expect(headline(read(street(works.slice(0, 1), 1))).rest).toBe(
    'utility work on 202 m since July 2020, by Thames Water.'
  );
});

test("the picture is safe with an ampersand, and doesn't squeeze in every company", () => {
  const rows = ['A & B', 'C', 'D', 'E', 'F', 'G'].map((name) => ({
    name,
    type: 'water',
    tally: 1,
    bars: []
  }));
  const svg = card({
    name: 'Smith & Sons Lane',
    under: '',
    tally: '6',
    rest: '',
    rows,
    days: 2344
  });
  expect(svg).not.toMatch(/&(?!#)/);
  expect(svg).toContain('and 2 more');
});

test('a long name stays inside the picture', () => {
  const name = 'A4103 from Moorend Wychend Road to Grove Farm Road';
  const drawing = card({
    name,
    under: 'Eggleton',
    tally: '55',
    rest: 'works',
    rows: [],
    days: 2344
  });
  const font = { fontFiles: ['scripts/fonts/archivo-bold-condensed.ttf'], loadSystemFonts: false };
  const { x, width } = new Resvg(drawing.replace(/<rect width="100%".*?>/, ''), {
    font
  }).getBBox()!;
  expect(x + width).toBeLessThan(WIDTH - 50);
});
