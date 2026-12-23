import type { Column } from './components/Table.svelte';
import { number, slug, streetPath } from './format.ts';
import type { CompanyRow, CouncilRow, StreetRow, Type } from './types.ts';

/** Any fewer works than this and one late job makes a company look terrible */
const ENOUGH = 30;

const TYPES: Record<Type, string> = {
  water: 'Water',
  gas: 'Gas',
  power: 'Power',
  telecoms: 'Telecoms',
  other: 'Other',
  roads: 'Roads'
};

type Judged = { works: number; judged: number; longer: number; late: number };

/** The columns that anything with a permit to be judged against has */
export function judged<Row>(read: (row: Row) => Judged): Column<Row>[] {
  const share = (label: string, part: 'longer' | 'late'): Column<Row> => ({
    label,
    value: (row) => {
      const counts = read(row);
      return counts.judged ? Math.round((counts[part] / counts.judged) * 1000) / 10 : 0;
    },
    show(row) {
      const counts = read(row);
      if (counts.judged < ENOUGH) return 'Too few';
      return `${((counts[part] / counts.judged) * 100).toFixed(1)}%`;
    }
  });
  return [
    { label: 'Works', value: (row) => read(row).works, show: (row) => number(read(row).works) },
    { label: 'Works with a permit to compare', value: (row) => read(row).judged, csvOnly: true },
    share('Longer than first permitted', 'longer'),
    share('Past final end date', 'late')
  ];
}

export const companyColumns: Column<CompanyRow>[] = [
  {
    label: 'Company',
    value: ([name]) => name,
    href: ([name]) => `/company/${slug(name)}`,
    colour: ([, type]) => type
  },
  { label: 'Type', value: ([, type]) => TYPES[type], spare: true },
  ...judged<CompanyRow>(([, , works, judged, longer, late]) => ({ works, judged, longer, late }))
];

export const councilColumns: Column<CouncilRow>[] = [
  { label: 'Council', value: ([name]) => name, href: ([, slug]) => `/council/${slug}` },
  {
    label: 'Streets dug',
    value: ([, , streets]) => streets,
    show: ([, , streets]) => number(streets)
  },
  ...judged<CouncilRow>(([, , , works, judged, longer, late]) => ({ works, judged, longer, late }))
];

/** Streets by how often they're dug for their length. On a council's own page, its name goes without saying */
export function streetColumns(councils: Map<string, string>, here = ''): Column<StreetRow>[] {
  const council = ([, , , slug]: StreetRow) => councils.get(slug) ?? '';
  return [
    {
      label: 'Street',
      value: ([, name]) => name,
      href: ([usrn, name, place]) => streetPath(usrn, name, place),
      note: (row) =>
        [...new Set([row[2], council(row)])].filter((name) => name && name !== here).join(', ')
    },
    { label: 'Place', value: ([, , place]) => place, csvOnly: true },
    { label: 'Council', value: council, csvOnly: true },
    { label: 'USRN', value: ([usrn]) => usrn, csvOnly: true },
    { label: 'Works', value: (row) => row[5], show: (row) => number(row[5]) },
    { label: 'Metres', value: (row) => row[4], show: (row) => number(row[4]) },
    { label: 'Works per km', value: (row) => Math.round((row[5] / row[4]) * 1000) }
  ];
}
