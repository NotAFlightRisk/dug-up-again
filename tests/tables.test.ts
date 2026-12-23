import { expect, test } from 'vitest';
import { companyColumns } from '../src/lib/columns.ts';
import { toCsv } from '../src/lib/csv.ts';
import { span } from '../src/lib/format.ts';
import type { CompanyRow } from '../src/lib/types.ts';

test('only cells that need quotes get them', () => {
  expect(toCsv([['High Street, Deal', 3, 'the "A2"']])).toBe(
    '"High Street, Deal",3,"the ""A2"""\n'
  );
});

test('a company with a handful of works gets no share', () => {
  const shares = (row: CompanyRow) =>
    companyColumns
      .filter(({ csvOnly }) => !csvOnly)
      .slice(-2)
      .map(({ show, value }) => (show ?? value)(row));
  expect(shares(['Tiny Fibre', 'telecoms', 5, 5, 4, 1])).toEqual(['Too few', 'Too few']);
  expect(shares(['Thames Water', 'water', 200, 100, 25, 5])).toEqual(['25.0%', '5.0%']);
});

test('date ranges only say the month and year once', () => {
  expect(span(0, 0)).toBe('1 Jul 2020');
  expect(span(0, 4)).toBe('1 to 5 Jul 2020');
  expect(span(0, 31)).toBe('1 Jul to 1 Aug 2020');
  expect(span(0, 184)).toBe('1 Jul 2020 to 1 Jan 2021');
});
